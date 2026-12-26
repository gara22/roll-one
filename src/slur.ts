/** Beers from which speech gets slurred, and from which hiccups cut into it. */
const SLURS = 3
const HICCUPS = 4

/**
 * Says something the way a drunk would: "s" turns into "sh" from the third beer, and a hiccup comes
 * after the first sentence at the fourth. The letters sz, cs and zs stay as they are, or nobody could
 * read it. `step` is the step of drunkenness.
 */
export function slur(line: string, step: number) {
  if (step < SLURS) return line
  const slurred = line.replace(/(?<![cz])s+(?![sz])/gi, (s) => `${s}h`)
  return step < HICCUPS ? slurred : slurred.replace(/[.?!](?= \p{Lu}|$)/u, (end) => `${end} Hukk.`)
}
