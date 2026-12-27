// The global notes as files in a folder the person's own cloud app (OneDrive,
// Dropbox...) copies between computers: `<id>.md`, a deleted one in `Deleted/`.
// A file that is missing never deletes a note: only one in `Deleted/` does.
// What reads and writes them is in register.tsx: the plugin directory wants every
// use of `$` in one file.
import { clean } from './editor'

export const DELETED = 'Deleted'
/** In `Deleted/` in place of the text once that is deleted for good. */
export const GONE = '(deleted for good)'
/** The base of a note that left the shared ones here: its file is let be. */
export const OFF = 'off'
export const MAX_BYTES = 400_000
export const LEASE_MS = 120_000
export const TYPING_MS = 10_000

/** A number of 16 digits for a text (cyrb53). */
export const digest = (text: string) => {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  const s = clean(text)
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return String(4294967296 * (2097151 & b) + (a >>> 0)).padStart(16, '0')
}
/** The id of a second version of a note: the same on every computer. */
export const copyId = (id: string, text: string) => `${id.slice(0, 13)}${digest(text)}`

export type Local = { text: string; isGone: boolean }
export type Files = { live?: string; deleted?: string }
export type Plan = {
  /** What the note becomes here. */
  keep?: Local
  erase?: true
  /** Saved as a note of its own. */
  copy?: string
  /** The files to write; null removes one. */
  live?: string | null
  deleted?: string | null
  /** What both sides then hold; null forgets it. */
  base?: string | null
}

const gone = (text: string) => `x${digest(text)}`

/** `base`: what the note was when both sides last agreed. */
export const decide = (local: Local | undefined, files: Files, base: string | undefined): Plan => {
  const plan: Plan = {}
  let { live, deleted } = files
  if (live !== undefined && deleted !== undefined) {
    // The same text: a deletion still on its way. Another: it was written in since.
    if (digest(live) === digest(deleted)) {
      live = undefined
      plan.live = null
    } else {
      deleted = undefined
      plan.deleted = null
    }
  }
  const there = live === undefined ? undefined : digest(live)

  if (!local) {
    if (base === OFF) return {}
    if (live !== undefined) {
      if (base === there) return { ...plan, live: null, deleted: GONE, base: null }
      return { ...plan, keep: { text: live, isGone: false }, base: there! }
    }
    if (base === undefined) return plan
    return deleted === GONE ? { ...plan, base: null } : { ...plan, deleted: GONE, base: null }
  }

  const here = digest(local.text)
  if (local.isGone) {
    if (live !== undefined) {
      if (base === there) return { ...plan, live: null, deleted: local.text, base: gone(local.text) }
      return { ...plan, keep: { text: live, isGone: false }, base: there! }
    }
    if (deleted === GONE) return base === gone(GONE) ? plan : { ...plan, erase: true, base: null }
    return base === here ? { ...plan, deleted: local.text, base: gone(local.text) } : plan
  }

  if (live !== undefined) {
    if (here === there) return { ...plan, base: here }
    if (base === here) return { ...plan, keep: { text: live, isGone: false }, base: there! }
    if (base === there) return { ...plan, live: local.text, base: here }
    return { ...plan, copy: live, live: local.text, base: here }
  }
  // Deleted there, and not written in here since.
  if (deleted !== undefined && base === here)
    return { ...plan, keep: { text: deleted === GONE ? local.text : deleted, isGone: true }, base: gone(deleted) }
  return { ...plan, live: local.text, ...(deleted !== undefined && { deleted: null }), base: here }
}

export type Synced = { folder: string; base: Record<string, string>; changes: number }
export const inside = (folder: string) => (/[\\/]Side Notes$/.test(folder) ? folder : `${folder.replace(/[\\/]$/, '')}/Side Notes`)
