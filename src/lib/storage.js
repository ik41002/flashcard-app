const STORAGE_KEY = 'flashcards.v1'

/**
 * @typedef {{
 *   id: string
 *   frontText: string
 *   backText: string
 *   frontImage: string | null
 *   backImage: string | null
 * }} Card
 */

/** @returns {Card[]} */
export function loadCards() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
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
