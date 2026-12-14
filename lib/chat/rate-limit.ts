// Limiteur en mémoire. Sur un hébergement serverless (Vercel), chaque instance a son propre
// compteur : il freine les abus courants mais n'est pas une garantie globale.

const WINDOWS = [
  { ms: 60_000, max: 10 },
  { ms: 3_600_000, max: 60 },
]
const MAX_TRACKED = 5_000

const hits = new Map<string, number[]>()

/** Renvoie 0 si la requête est acceptée, sinon le nombre de secondes à attendre. */
export function rateLimit(key: string, now = Date.now()): number {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOWS[WINDOWS.length - 1].ms)

  for (const { ms, max } of WINDOWS) {
    const inWindow = recent.filter((t) => now - t < ms)
    if (inWindow.length >= max) {
      hits.set(key, recent)
      return Math.ceil((inWindow[0] + ms - now) / 1000)
    }
  }

  recent.push(now)
  hits.delete(key)
  hits.set(key, recent)
  if (hits.size > MAX_TRACKED) hits.delete(hits.keys().next().value!)
  return 0
}
