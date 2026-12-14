// Fournisseurs IA (serveur uniquement). Tous exposent l'API « chat completions » compatible OpenAI :
// ajouter un fournisseur revient à ajouter une entrée dans REGISTRY.
import type { ChatErrorCode, ChatTurn } from './shared'

interface ProviderDefinition {
  keyEnv: string
  baseUrlEnv: string
  modelsEnv: string
  baseUrl: string
  models: string[]
  params: (model: string) => Record<string, unknown>
}

const REGISTRY: Record<string, ProviderDefinition> = {
  groq: {
    keyEnv: 'GROQ_API_KEY',
    baseUrlEnv: 'GROQ_BASE_URL',
    modelsEnv: 'GROQ_MODELS',
    baseUrl: 'https://api.groq.com/openai/v1',
    // Le quota gratuit est compté par modèle : les suivants prennent le relais.
    models: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
    params: (model) => {
      if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'low', include_reasoning: false }
      if (model.startsWith('qwen/')) return { reasoning_effort: 'none' }
      return {}
    },
  },
  openrouter: {
    keyEnv: 'OPENROUTER_API_KEY',
    baseUrlEnv: 'OPENROUTER_BASE_URL',
    modelsEnv: 'OPENROUTER_MODELS',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['nvidia/nemotron-3.5-lightning:free', 'google/gemma-4-31b-it:free'],
    params: () => ({ reasoning: { enabled: false } }),
  },
  gemini: {
    keyEnv: 'GEMINI_API_KEY',
    baseUrlEnv: 'GEMINI_BASE_URL',
    modelsEnv: 'GEMINI_MODELS',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-flash-latest'],
    params: () => ({}),
  },
}

const DEFAULT_ORDER = 'groq,openrouter,gemini'
const CONNECT_TIMEOUT_MS = 12_000
const IDLE_TIMEOUT_MS = 12_000
const TOTAL_TIMEOUT_MS = 45_000
const MAX_OUTPUT_TOKENS = 700

export class ProviderError extends Error {
  constructor(
    public code: ChatErrorCode,
    detail: string,
  ) {
    super(detail)
  }
}

interface Candidate {
  provider: string
  model: string
  url: string
  apiKey: string
  params: Record<string, unknown>
}

const list = (value: string) => value.split(',').map((s) => s.trim()).filter(Boolean)

function candidates(): Candidate[] {
  return list(process.env.CHAT_PROVIDERS || DEFAULT_ORDER).flatMap((name) => {
    const def = REGISTRY[name]
    const apiKey = def && process.env[def.keyEnv]?.trim()
    if (!def || !apiKey) return []
    const url = `${process.env[def.baseUrlEnv] || def.baseUrl}/chat/completions`
    const models = process.env[def.modelsEnv] ? list(process.env[def.modelsEnv]!) : def.models
    return models.map((model) => ({ provider: name, model, url, apiKey, params: def.params(model) }))
  })
}

export interface Completion {
  /** Morceaux de texte au fil de la génération ; lève ProviderError en cas de coupure. */
  stream: AsyncGenerator<string, { truncated: boolean }>
}

async function open(candidate: Candidate, messages: (ChatTurn | { role: 'system'; content: string })[], signal: AbortSignal): Promise<Completion> {
  const controller = new AbortController()
  let timedOut = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const arm = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, ms)
  }
  const combined = AbortSignal.any([signal, controller.signal, AbortSignal.timeout(TOTAL_TIMEOUT_MS)])

  const fail = (error: unknown, fallback: ChatErrorCode): ProviderError => {
    clearTimeout(timer)
    if (error instanceof ProviderError) return error
    const name = error instanceof Error ? error.name : ''
    const detail = error instanceof Error ? error.message : String(error)
    return new ProviderError(timedOut || name === 'TimeoutError' ? 'timeout' : fallback, detail)
  }

  async function* read(): AsyncGenerator<string, { truncated: boolean }> {
    arm(CONNECT_TIMEOUT_MS)
    const response = await fetch(candidate.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${candidate.apiKey}` },
      body: JSON.stringify({
        model: candidate.model,
        messages,
        temperature: 0.3,
        max_tokens: MAX_OUTPUT_TOKENS,
        stream: true,
        ...candidate.params,
      }),
      signal: combined,
    })

    if (!response.ok) {
      const body = (await response.text().catch(() => '')).slice(0, 300)
      // 413 : Groq l'utilise quand le quota de tokens par minute est dépassé.
      const quota = response.status === 429 || response.status === 402 || response.status === 413
      throw new ProviderError(quota ? 'quota_exceeded' : 'unavailable', `HTTP ${response.status} ${body}`)
    }
    if (!response.body) throw new ProviderError('unavailable', 'réponse sans corps')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let finished = false
    let truncated = false
    let hasText = false

    try {
      while (!finished) {
        arm(IDLE_TIMEOUT_MS)
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const data = line.slice(5).trim()
          if (data === '[DONE]') {
            finished = true
            break
          }
          let chunk
          try {
            chunk = JSON.parse(data)
          } catch {
            throw new ProviderError('unavailable', 'réponse mal formée')
          }
          if (chunk?.error) throw new ProviderError('unavailable', String(chunk.error.message))
          const choice = chunk?.choices?.[0]
          if (choice?.finish_reason) {
            finished = true
            truncated = choice.finish_reason === 'length'
          }
          const text = choice?.delta?.content
          if (typeof text === 'string' && text) {
            hasText = true
            yield text
          }
        }
      }
    } finally {
      clearTimeout(timer)
      reader.cancel().catch(() => {})
    }

    if (!hasText) throw new ProviderError('unavailable', 'réponse vide')
    if (!finished) throw new ProviderError('interrupted', 'flux coupé avant la fin')
    return { truncated }
  }

  const source = read()
  // On attend le premier morceau : tant que rien n'est parti au client, un autre modèle peut prendre le relais.
  let first: IteratorResult<string, { truncated: boolean }>
  try {
    first = await source.next()
  } catch (error) {
    throw fail(error, 'unavailable')
  }

  async function* stream(): AsyncGenerator<string, { truncated: boolean }> {
    try {
      let step = first
      while (!step.done) {
        yield step.value
        step = await source.next()
      }
      return step.value
    } catch (error) {
      throw fail(error, 'interrupted')
    } finally {
      clearTimeout(timer)
      controller.abort()
    }
  }

  return { stream: stream() }
}

/** Essaie chaque modèle configuré jusqu'à ce que l'un d'eux commence à répondre. */
export async function createCompletion(
  system: string,
  history: ChatTurn[],
  signal: AbortSignal,
): Promise<Completion> {
  const options = candidates()
  if (options.length === 0) throw new ProviderError('not_configured', 'aucune clé API définie')

  const messages = [{ role: 'system' as const, content: system }, ...history]
  const failures: ProviderError[] = []
  const deadline = Date.now() + TOTAL_TIMEOUT_MS

  for (const candidate of options) {
    try {
      return await open(candidate, messages, signal)
    } catch (error) {
      if (signal.aborted) throw new ProviderError('interrupted', 'client déconnecté')
      const failure = error as ProviderError
      failures.push(failure)
      // Jamais la clé ni les messages du visiteur dans les logs.
      console.warn(`[chat] ${candidate.provider}/${candidate.model} : ${failure.code} ${failure.message.replaceAll(candidate.apiKey, '***')}`)
      if (Date.now() > deadline) break
    }
  }

  const code = failures.some((f) => f.code === 'quota_exceeded')
    ? 'quota_exceeded'
    : failures.at(-1)!.code
  throw new ProviderError(code, 'tous les modèles ont échoué')
}
