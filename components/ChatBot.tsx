'use client'

import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Bot, User, Square, RotateCcw, Trash2 } from 'lucide-react'
import { useChat, type ChatMessage } from '@/hooks/use-chat'
import { CONTACT_EMAIL, ERROR_MESSAGES, MAX_USER_CHARS, type ChatLang } from '@/lib/chat/shared'
import { useLanguage } from '@/utils/language-context'

const TEXT = {
  fr: {
    title: 'Assistant IA',
    welcome: "Bonjour ! Je suis l'assistant IA d'Ainamirindra. Posez-moi vos questions sur son parcours, ses projets ou ses compétences.",
    suggestions: ['Qui est Ainamirindra ?', 'Quelles sont ses compétences ?', 'Parlez-moi de StageConnect', 'Comment le contacter ?'],
    placeholder: 'Posez votre question…',
    hint: 'Entrée pour envoyer · Réponses générées par IA',
    open: 'Ouvrir le chatbot',
    close: 'Fermer le chatbot',
    reset: 'Nouvelle conversation (efface l’historique)',
    send: 'Envoyer',
    stop: 'Arrêter la réponse',
    retry: 'Réessayer',
    partial: 'Réponse incomplète',
    contact: 'Ou écrivez à',
  },
  en: {
    title: 'AI Assistant',
    welcome: "Hi! I'm Ainamirindra's AI assistant. Ask me about his background, projects or skills.",
    suggestions: ['Who is Ainamirindra?', 'What are his skills?', 'Tell me about StageConnect', 'How can I contact him?'],
    placeholder: 'Ask your question…',
    hint: 'Enter to send · AI-generated answers',
    open: 'Open chatbot',
    close: 'Close chatbot',
    reset: 'New conversation (clears history)',
    send: 'Send',
    stop: 'Stop answer',
    retry: 'Retry',
    partial: 'Incomplete answer',
    contact: 'Or write to',
  },
} satisfies Record<ChatLang, unknown>

const INLINE = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<>()]+[^\s<>().,;:!?]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g

/** Gras, liens et emails, sans jamais injecter de HTML. */
function formatText(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    const href = part.startsWith('http') ? part : `mailto:${part}`
    return (
      <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 break-all">
        {part}
      </a>
    )
  })
}

function Avatar({ isUser }: { isUser?: boolean }) {
  return (
    <div
      className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center shadow
        ${isUser ? 'bg-accent text-white' : 'bg-card border border-border text-accent'}`}
    >
      {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
    </div>
  )
}

const Bubble = memo(function Bubble({ message, partialLabel }: { message: ChatMessage; partialLabel: string }) {
  const isUser = message.role === 'user'
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <Avatar isUser={isUser} />
      <div className={`flex flex-col gap-0.5 min-w-0 max-w-[82%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]
            ${isUser ? 'bg-accent text-white rounded-tr-sm' : 'bg-card text-foreground border border-border rounded-tl-sm'}`}
        >
          {formatText(message.content)}
        </div>
        {message.partial && <span className="text-[10px] text-muted-foreground">{partialLabel}</span>}
      </div>
    </motion.div>
  )
})

export default function ChatBot() {
  // LanguageProvider n'est pas monté au tout premier rendu.
  let lang: ChatLang = 'en'
  try {
    lang = useLanguage().language
  } catch {}
  const text = TEXT[lang]

  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const { messages, isLoading, error, send, retry, stop, reset } = useChat(lang)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const stickToBottom = useRef(true)

  // Suit la réponse, sauf si le visiteur est remonté lire un message.
  useEffect(() => {
    const box = scrollRef.current
    if (box && stickToBottom.current) box.scrollTop = box.scrollHeight
  }, [messages, isLoading, error, isOpen])

  useEffect(() => {
    if (!isOpen) return
    stickToBottom.current = true
    // Pas de focus automatique au tactile : le clavier masquerait la conversation.
    const timer = window.matchMedia('(pointer: fine)').matches
      ? setTimeout(() => inputRef.current?.focus(), 250)
      : undefined
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  useEffect(() => {
    const field = inputRef.current
    if (!field) return
    field.style.height = 'auto'
    field.style.height = `${Math.min(field.scrollHeight, 96)}px`
  }, [input, isOpen])

  const submit = (value: string) => {
    stickToBottom.current = true
    if (send(value)) setInput('')
  }

  const waiting = isLoading && messages.at(-1)?.role !== 'assistant'

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl bg-accent flex items-center justify-center text-white"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.93 }}
        aria-label={isOpen ? text.close : text.open}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!isOpen && <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="chatwindow"
            role="dialog"
            aria-label={text.title}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed bottom-24 right-4 left-4 sm:left-auto sm:right-6 z-50 sm:w-[380px]
              h-[min(560px,calc(100dvh-8rem))] flex flex-col rounded-lg shadow-2xl overflow-hidden
              border border-border bg-background"
          >
            <div className="flex items-center gap-3 px-4 py-3 bg-card border-b border-border shrink-0">
              <div className="w-8 h-8 rounded-md bg-accent/10 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-accent" />
              </div>
              <p className="flex-1 min-w-0 text-sm font-bold text-gray-600 dark:text-white">{text.title}</p>
              <button
                type="button"
                onClick={() => {
                  reset()
                  setInput('')
                }}
                disabled={messages.length === 0}
                className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors disabled:opacity-30"
                aria-label={text.reset}
                title={text.reset}
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors"
                aria-label={text.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={scrollRef}
              onScroll={(e) => {
                const box = e.currentTarget
                stickToBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60
              }}
              className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3"
              aria-live="polite"
              aria-busy={isLoading}
            >
              <Bubble message={{ id: 'welcome', role: 'assistant', content: text.welcome }} partialLabel="" />

              {messages.length === 0 && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {text.suggestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => submit(question)}
                      className="text-left text-xs rounded-full border border-accent/30 px-3 py-1.5 text-foreground hover:bg-accent/10 transition-colors"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((message) => (
                <Bubble key={message.id} message={message} partialLabel={text.partial} />
              ))}

              {waiting && (
                <div className="flex gap-2" role="status" aria-label={text.title}>
                  <Avatar />
                  <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                    {[0, 150, 300].map((delay) => (
                      <span key={delay} className="w-1.5 h-1.5 rounded-full bg-accent/60 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div role="alert" className="text-xs rounded-lg px-3 py-2 border border-red-500/30 bg-red-500/10 text-foreground space-y-1.5">
                  <p>{ERROR_MESSAGES[lang][error]}</p>
                  <p>
                    {text.contact} {formatText(CONTACT_EMAIL)}
                  </p>
                  {error !== 'forbidden' && error !== 'invalid_request' && (
                    <button type="button" onClick={retry} className="inline-flex items-center gap-1 font-semibold text-accent">
                      <RotateCcw className="w-3 h-3" />
                      {text.retry}
                    </button>
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                submit(input)
              }}
              className="shrink-0 px-3 py-3 border-t border-border bg-card"
            >
              <div className="flex items-end gap-2 bg-background rounded-lg px-3 py-2 border border-border focus-within:border-accent/50 transition-colors">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault()
                      submit(input)
                    }
                  }}
                  placeholder={text.placeholder}
                  aria-label={text.placeholder}
                  maxLength={MAX_USER_CHARS}
                  enterKeyHint="send"
                  // 16 px sur mobile : évite le zoom automatique d'iOS.
                  className="flex-1 resize-none bg-transparent text-base sm:text-sm leading-6 text-foreground placeholder:text-muted-foreground outline-none"
                />
                {isLoading ? (
                  <button
                    key="stop"
                    type="button"
                    onClick={stop}
                    className="w-8 h-8 shrink-0 rounded-md bg-accent flex items-center justify-center text-white"
                    aria-label={text.stop}
                    title={text.stop}
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    key="send"
                    type="submit"
                    disabled={!input.trim()}
                    className="w-8 h-8 shrink-0 rounded-md bg-accent flex items-center justify-center text-white disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={text.send}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground text-center mt-1.5">{text.hint}</p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
