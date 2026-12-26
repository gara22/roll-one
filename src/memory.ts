/** What the browser remembers between visits. Without storage it only lasts until the page closes. */
const PREFIX = 'roll-one.'
const known = new Map<string, string>()

export function remember(key: string, value: string) {
  known.set(key, value)
  try {
    localStorage.setItem(PREFIX + key, value)
  } catch {
    // Private windows and full or forbidden storage: nothing to be done.
  }
}

export function recall(key: string): string | null {
  try {
    return known.get(key) ?? localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}
