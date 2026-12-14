'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatRequestError, requestChat } from '@/lib/chat/client'
import { HISTORY_TURNS, MAX_USER_CHARS, type ChatErrorCode, type ChatLang, type ChatRole } from '@/lib/chat/shared'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  /** Réponse coupée (arrêt, erreur ou limite de longueur). */
  partial?: boolean
}

const STORAGE_KEY = 'portfolio-chat'

function load(): ChatMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved)
      ? saved.filter((m) => m && typeof m.id === 'string' && typeof m.content === 'string')
      : []
  } catch {
    return []
  }
}

/** État de la conversation : historique, envoi, streaming, erreurs. */
export function useChat(lang: ChatLang) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<ChatErrorCode | null>(null)
  // Référence synchrone : bloque un second envoi avant même le rendu suivant.
  const request = useRef<AbortController | null>(null)
  const messagesRef = useRef<ChatMessage[]>([])

  const commit = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next
    setMessages(next)
  }, [])

  const persist = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messagesRef.current.slice(-30)))
    } catch {
      // stockage indisponible : la conversation reste en mémoire
    }
  }

  useEffect(() => {
    commit(load())
    return () => request.current?.abort()
  }, [commit])

  const run = useCallback(
    async (history: ChatMessage[]) => {
      const controller = new AbortController()
      request.current = controller
      const replyId = crypto.randomUUID()
      let reply = ''

      const show = (content: string, partial?: boolean) => {
        if (request.current !== controller) return
        commit([...history, { id: replyId, role: 'assistant', content, partial }])
      }

      commit(history)
      setError(null)
      setIsLoading(true)

      try {
        const { truncated } = await requestChat({
          messages: history.slice(-HISTORY_TURNS).map(({ role, content }) => ({ role, content })),
          lang,
          signal: controller.signal,
          onText: (text) => {
            reply = text
            show(text)
          },
        })
        show(reply, truncated)
      } catch (err) {
        if (request.current !== controller) return
        if (reply) show(reply, true)
        if (!controller.signal.aborted) {
          setError(err instanceof ChatRequestError ? err.code : 'unavailable')
        }
      } finally {
        if (request.current === controller) {
          request.current = null
          setIsLoading(false)
          persist()
        }
      }
    },
    [commit, lang],
  )

  const send = useCallback(
    (raw: string): boolean => {
      const content = raw.trim().slice(0, MAX_USER_CHARS)
      if (!content || request.current) return false
      let history = messagesRef.current
      // Une question restée sans réponse est remplacée par la nouvelle.
      if (history.at(-1)?.role === 'user') history = history.slice(0, -1)
      void run([...history, { id: crypto.randomUUID(), role: 'user', content }])
      return true
    },
    [run],
  )

  const retry = useCallback(() => {
    if (request.current) return
    const history = messagesRef.current
    const lastUser = history.map((m) => m.role).lastIndexOf('user')
    if (lastUser >= 0) void run(history.slice(0, lastUser + 1))
  }, [run])

  const stop = useCallback(() => request.current?.abort(), [])

  const reset = useCallback(() => {
    request.current?.abort()
    request.current = null
    setIsLoading(false)
    setError(null)
    commit([])
    persist()
  }, [commit])

  return { messages, isLoading, error, send, retry, stop, reset }
}
