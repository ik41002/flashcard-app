const STORAGE_KEY = 'flashcards.v1'
const LAST_SUBJECT_KEY = 'flashcards.v1.lastSubject'

export const UNCATEGORIZED = 'Uncategorized'

/**
 * @typedef {{
 *   id: string
 *   subject: string
 *   frontText: string
 *   backText: string
 *   frontImage: string | null
 *   backImage: string | null
 * }} Card
 */

/**
 * @param {Partial<Card> & { id: string }} card
 * @returns {Card}
 */
export function normalizeCard(card) {
  const subject = typeof card.subject === 'string' ? card.subject.trim() : ''
  return {
    id: card.id,
    subject: subject || UNCATEGORIZED,
    frontText: card.frontText ?? '',
    backText: card.backText ?? '',
    frontImage: card.frontImage ?? null,
    backImage: card.backImage ?? null,
  }
}

/** @returns {Card[]} */
export function loadCards() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeCard)
  } catch {
    return []
  }
}

/**
 * Unique subjects from a deck, sorted A–Z.
 * @param {Card[]} cards
 * @returns {string[]}
 */
export function listSubjects(cards) {
  return [...new Set(cards.map((card) => card.subject))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  )
}

/**
 * Filter by subject (or keep all), then sort so matching subjects group together.
 * @param {Card[]} cards
 * @param {string} subjectFilter `'all'` or a subject name
 * @returns {Card[]}
 */
export function cardsForStudy(cards, subjectFilter) {
  const filtered =
    subjectFilter === 'all'
      ? cards
      : cards.filter((card) => card.subject === subjectFilter)

  return [...filtered].sort((a, b) => {
    const bySubject = a.subject.localeCompare(b.subject, undefined, {
      sensitivity: 'base',
    })
    if (bySubject !== 0) return bySubject
    return a.frontText.localeCompare(b.frontText, undefined, {
      sensitivity: 'base',
    })
  })
}

/** @returns {string} */
export function loadLastSubject() {
  try {
    const raw = localStorage.getItem(LAST_SUBJECT_KEY)
    return typeof raw === 'string' ? raw : ''
  } catch {
    return ''
  }
}

/** @param {string} subject */
export function saveLastSubject(subject) {
  const trimmed = subject.trim()
  if (trimmed) localStorage.setItem(LAST_SUBJECT_KEY, trimmed)
}

/** @param {Card[]} cards */
export function saveCards(cards) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
}

/**
 * Read an image file as a data URL for local storage.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

export function createId() {
  return crypto.randomUUID()
}
