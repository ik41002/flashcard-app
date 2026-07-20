const STORAGE_KEY = 'flashcards.v1'
const LAST_SUBJECT_KEY = 'flashcards.v1.lastSubject'

export const UNCATEGORIZED = 'Uncategorized'

/** @typedef {'correct' | 'wrong'} StudyResult */

/**
 * @typedef {{
 *   id: string
 *   subject: string
 *   frontText: string
 *   backText: string
 *   frontImage: string | null
 *   backImage: string | null
 *   lastResult: StudyResult | null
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
    lastResult:
      card.lastResult === 'correct' || card.lastResult === 'wrong'
        ? card.lastResult
        : null,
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
 * @param {Card[]} cards
 * @returns {string[]}
 */
export function listSubjects(cards) {
  return [...new Set(cards.map((card) => card.subject))].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  )
}

/** @typedef {'unanswered' | 'wrong' | 'correct'} StudyPile */

/**
 * @param {StudyPile} pile
 * @param {StudyResult | null} result
 */
function matchesPile(pile, result) {
  if (pile === 'unanswered') return result === null
  return result === pile
}

/**
 * @param {Card[]} cards
 * @param {string} subject
 * @param {StudyPile} pile
 * @returns {Card[]}
 */
export function cardsForStudy(cards, subject, pile) {
  return cards
    .filter((card) => card.subject === subject && matchesPile(pile, card.lastResult))
    .sort((a, b) =>
      a.frontText.localeCompare(b.frontText, undefined, { sensitivity: 'base' }),
    )
}

/**
 * @param {Card[]} cards
 * @param {string} subject
 * @param {StudyPile} pile
 * @returns {number}
 */
export function countInPile(cards, subject, pile) {
  return cardsForStudy(cards, subject, pile).length
}

/**
 * @typedef {{
 *   subject: string
 *   total: number
 *   unanswered: number
 *   wrong: number
 *   correct: number
 * }} SubjectStats
 */

/**
 * @param {Card[]} cards
 * @returns {SubjectStats[]}
 */
export function listSubjectStats(cards) {
  return listSubjects(cards).map((subject) => ({
    subject,
    total: cards.filter((card) => card.subject === subject).length,
    unanswered: countInPile(cards, subject, 'unanswered'),
    wrong: countInPile(cards, subject, 'wrong'),
    correct: countInPile(cards, subject, 'correct'),
  }))
}

/**
 * @param {Card[]} cards
 * @param {string} subject
 * @returns {Card[]}
 */
export function cardsForPractice(cards, subject) {
  return cards
    .filter((card) => card.subject === subject && card.lastResult !== 'correct')
    .sort((a, b) => {
      const rank = (result) => (result === null ? 0 : 1)
      const byPile = rank(a.lastResult) - rank(b.lastResult)
      if (byPile !== 0) return byPile
      return a.frontText.localeCompare(b.frontText, undefined, { sensitivity: 'base' })
    })
}

/**
 * Correct cards in a subject, for optional review practice.
 * @param {Card[]} cards
 * @param {string} subject
 * @returns {Card[]}
 */
export function cardsForReview(cards, subject) {
  return cardsForStudy(cards, subject, 'correct')
}

/**
 * @param {Card[]} cards
 * @param {string} id
 * @param {StudyResult} result
 * @returns {Card[]}
 */
export function setCardResult(cards, id, result) {
  return cards.map((card) =>
    card.id === id ? { ...card, lastResult: result } : card,
  )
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
 * @param {Card[]} cards
 * @param {string} id
 * @returns {Card[]}
 */
export function deleteCard(cards, id) {
  return cards.filter((card) => card.id !== id)
}

/**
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
