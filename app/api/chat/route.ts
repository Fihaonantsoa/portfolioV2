import { z } from 'zod'
import { buildSystemPrompt } from '@/lib/chat/portfolio-context'
import { createCompletion, ProviderError } from '@/lib/chat/providers'
import { rateLimit } from '@/lib/chat/rate-limit'
import {
  HISTORY_TURNS,
  MAX_USER_CHARS,
  type ChatErrorCode,
  type ChatStreamEvent,
  type ChatTurn,
} from '@/lib/chat/shared'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_BODY_BYTES = 40_000
const MAX_HISTORY_CHARS = 6_000
const MAX_ASSISTANT_CHARS = 2_000

const bodySchema = z.object({
  lang: z.enum(['fr', 'en']).default('fr'),
  messages: z
    .array(
      z.object({
        // Le rôle « system » est refusé : seul le serveur écrit les consignes.
        role: z.enum(['user', 'assistant']),
        content: z.string().max(10_000),
      }),
    )
    .min(1)
    .max(30),
})

const STATUS: Record<ChatErrorCode, number> = {
  invalid_request: 400,
  forbidden: 403,
  rate_limited: 429,
  quota_exceeded: 429,
  not_configured: 503,
  unavailable: 502,
  timeout: 504,
  interrupted: 502,
  network: 502,
}

function errorResponse(code: ChatErrorCode, status = STATUS[code], headers?: HeadersInit) {
  return Response.json({ error: { code } }, { status, headers })
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** Nettoie et borne l'historique reçu ; renvoie null s'il n'est pas exploitable. */
function prepareHistory(messages: ChatTurn[]): ChatTurn[] | null {
  const last = messages[messages.length - 1]
  if (last.role !== 'user' || !last.content.trim() || last.content.trim().length > MAX_USER_CHARS) return null

  const history: ChatTurn[] = []
  let total = 0
  for (const message of messages.slice(-HISTORY_TURNS).reverse()) {
    const limit = message.role === 'user' ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS
    const content = message.content.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, limit)
    if (!content) continue
    total += content.length
    if (total > MAX_HISTORY_CHARS) break
    history.unshift({ role: message.role, content })
  }
  while (history[0]?.role === 'assistant') history.shift()
  return history.length ? history : null
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return errorResponse('forbidden')
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return errorResponse('invalid_request', 415)
  }

  const ip =
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    'unknown'
  const retryAfter = rateLimit(ip)
  if (retryAfter) return errorResponse('rate_limited', 429, { 'Retry-After': String(retryAfter) })

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return errorResponse('invalid_request', 413)
  }

  let json: unknown
  try {
    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) return errorResponse('invalid_request', 413)
    json = JSON.parse(raw)
  } catch {
    return errorResponse('invalid_request')
  }

  const parsed = bodySchema.safeParse(json)
  const history = parsed.success ? prepareHistory(parsed.data.messages as ChatTurn[]) : null
  if (!parsed.success || !history) return errorResponse('invalid_request')

  const abort = new AbortController()
  request.signal.addEventListener('abort', () => abort.abort())

  let completion
  try {
    completion = await createCompletion(buildSystemPrompt(parsed.data.lang), history, abort.signal)
  } catch (error) {
    if (error instanceof ProviderError) return errorResponse(error.code)
    console.error('[chat] erreur interne :', error instanceof Error ? error.message : error)
    return errorResponse('unavailable', 500)
  }

  const encoder = new TextEncoder()
  const { stream } = completion
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const send = (event: ChatStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      try {
        const step = await stream.next()
        if (step.done) {
          send({ type: 'done', truncated: step.value.truncated })
          controller.close()
        } else {
          send({ type: 'delta', text: step.value })
        }
      } catch (error) {
        if (abort.signal.aborted) return
        const code = error instanceof ProviderError ? error.code : 'interrupted'
        console.warn(`[chat] flux interrompu : ${code}`)
        send({ type: 'error', code })
        controller.close()
      }
    },
    cancel() {
      abort.abort()
    },
  })

  return new Response(body, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
