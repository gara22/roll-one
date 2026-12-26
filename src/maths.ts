export interface Point {
  x: number
  y: number
}

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
export const mix = (from: number, to: number, t: number) => from + (to - from) * t
export const between = (min: number, max: number) => min + Math.random() * (max - min)

/** How much of the remaining way to cover this frame, so easing looks the same at any frame rate. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-dt * rate)

const table = Array.from({ length: 400 }, (_, i) => {
  const q = Math.sin(i * 127.1 + 3.7) * 43758.5
  return q - Math.floor(q)
})

/** A fixed random number from 0 to 1 for each index, so drawings look random but stand still. */
export const noise = (index: number) => table[Math.abs(Math.floor(index)) % table.length]!
