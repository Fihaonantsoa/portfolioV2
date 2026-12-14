// Communication navigateur → /api/chat.
import type { ChatErrorCode, ChatLang, ChatStreamEvent, ChatTurn } from './shared'
import { ERROR_MESSAGES } from './shared'

const CLIENT_TIMEOUT_MS = 55_000

export class ChatRequestError extends Error {
  constructor(public code: ChatErrorCode) {
    super(code)
  }
}

const isErrorCode = (value: unknown): value is ChatErrorCode =>
  typeof value === 'string' && value in ERROR_MESSAGES.fr

interface Options {
  messages: ChatTurn[]
  lang: ChatLang
  signal: AbortSignal
  onText: (textSoFar: string) => void
}

export async function requestChat({ messages, lang, signal, onText }: Options): Promise<{ truncated: boolean }> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS)
  const combined = AbortSignal.any([signal, timeout])

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, lang }),
      signal: combined,
    })

    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => null)
      const code = data?.error?.code
      throw new ChatRequestError(isErrorCode(code) ? code : 'unavailable')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let text = ''
    let result: { truncated: boolean } | null = null

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line) continue
        const event = JSON.parse(line) as ChatStreamEvent
        if (event.type === 'delta') {
          text += event.text
          onText(text)
        } else if (event.type === 'error') {
          throw new ChatRequestError(event.code)
        } else {
          result = { truncated: event.truncated } // on lit jusqu'à la fin du flux
        }
      }
    }
    if (!result) throw new ChatRequestError('interrupted')
    return result
  } catch (error) {
    if (signal.aborted || error instanceof ChatRequestError) throw error
    if (timeout.aborted) throw new ChatRequestError('timeout')
    throw new ChatRequestError(error instanceof SyntaxError ? 'interrupted' : 'network')
  }
}
