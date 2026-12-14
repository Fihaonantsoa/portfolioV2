// Contrat entre le navigateur et /api/chat. Aucun secret ici.

export type ChatRole = 'user' | 'assistant'
export type ChatLang = 'fr' | 'en'

export interface ChatTurn {
  role: ChatRole
  content: string
}

export const MAX_USER_CHARS = 500
/** Nombre de messages envoyés au serveur à chaque requête. */
export const HISTORY_TURNS = 8

export type ChatErrorCode =
  | 'invalid_request'
  | 'forbidden'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'not_configured'
  | 'unavailable'
  | 'timeout'
  | 'interrupted'
  | 'network'

/** Une ligne JSON par événement (NDJSON). */
export type ChatStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; truncated: boolean }
  | { type: 'error'; code: ChatErrorCode }

export const CONTACT_EMAIL = 'fihaonantsoacgm@gmail.com'

export const ERROR_MESSAGES: Record<ChatLang, Record<ChatErrorCode, string>> = {
  fr: {
    invalid_request: 'Ce message ne peut pas être envoyé. Reformulez-le ou démarrez une nouvelle conversation.',
    forbidden: 'Cette requête a été refusée.',
    rate_limited: 'Trop de messages en peu de temps. Patientez un instant puis réessayez.',
    quota_exceeded: "Le quota gratuit de l'IA est atteint pour le moment. Réessayez plus tard.",
    not_configured: "L'assistant n'est pas disponible pour le moment.",
    unavailable: "Le service d'IA est momentanément indisponible.",
    timeout: "L'IA met trop de temps à répondre.",
    interrupted: 'La réponse a été interrompue avant la fin.',
    network: 'Connexion impossible. Vérifiez votre réseau.',
  },
  en: {
    invalid_request: 'This message cannot be sent. Rephrase it or start a new conversation.',
    forbidden: 'This request was refused.',
    rate_limited: 'Too many messages in a short time. Please wait a moment and retry.',
    quota_exceeded: 'The free AI quota is reached for now. Please try again later.',
    not_configured: 'The assistant is not available right now.',
    unavailable: 'The AI service is temporarily unavailable.',
    timeout: 'The AI is taking too long to answer.',
    interrupted: 'The answer was interrupted before the end.',
    network: 'Connection failed. Check your network.',
  },
}
