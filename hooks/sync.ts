// The global notes as files in a folder the person's own cloud app (OneDrive,
// Dropbox...) copies between computers: `<id>.md`, a deleted one in `Deleted/`.
// A file that is missing never deletes a note: only one in `Deleted/` does.
import type { EngineInterface } from 'claude-code'

import { clean } from './editor'
import { isUntouched } from './texts'

const DELETED = 'Deleted'
/** In `Deleted/` in place of the text once that is deleted for good. */
export const GONE = '(deleted for good)'
/** The base of a note that left the shared ones here: its file is let be. */
export const OFF = 'off'
const MAX_BYTES = 400_000
const LEASE_MS = 120_000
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
export async function syncedOf($: EngineInterface) {
  return (await $.store.get('synced')) as Synced | undefined
}
export const inside = (folder: string) => (/[\\/]Side Notes$/.test(folder) ? folder : `${folder.replace(/[\\/]$/, '')}/Side Notes`)

// What was read, by path: read again once its time or size is another.
const seen = new Map<string, { mark: string; text: string }>()

/** One round, unless another conversation is at it. Rejects where the folder can't be read. */
export async function round($: EngineInterface, folder: string): Promise<void> {
  const now = await $.clock.now()
  const lease = await $.store.get('lease', { isVersioned: true })
  const until = Number(lease.value ?? 0)
  if (until > now && until <= now + LEASE_MS) return
  if (!(await $.store.set('lease', now + LEASE_MS, { ifVersion: lease.version })).isSet) return
  try {
    await exchange($, folder, now)
  } finally {
    await $.store.set('lease', 0)
  }
}

async function exchange($: EngineInterface, folder: string, now: number) {
  // Not made: a drive that is off or a cloud app that is gone must not pass for an empty one.
  if ((await $.fs.stat(folder)).kind !== 'dir') throw new Error('ENOTDIR')
  const root = inside(folder)
  const list = async (dir: string) => ((await $.fs.exists(dir)) ? (await $.fs.list(dir)).filter(f => f.kind === 'file') : [])
  type File = Awaited<ReturnType<typeof list>>[number]
  // Undefined: not all there yet, or not a note.
  const text = async (dir: string, file: File) => {
    if (file.size === 0 || file.size > MAX_BYTES) return undefined
    const path = `${dir}/${file.name}`
    const mark = `${file.mtimeMs} ${file.size}`
    const known = seen.get(path)
    if (known?.mark === mark) return known.text
    const got = await $.fs.read(path).catch(() => undefined)
    if (got === undefined) return undefined
    const read = got === '\n' ? '' : clean(got)
    seen.set(path, { mark, text: read })
    return read
  }
  // In one step: another conversation or the cloud app must not read half of it.
  const write = async (path: string, value: string | null, isThere: boolean) => {
    if (value === null) return isThere ? $.fs.remove(path) : undefined
    const part = path.replace(/md$/, 'tmp')
    await $.fs.write(part, value || '\n')
    await $.fs.rename(part, path)
  }

  const old = await syncedOf($)
  const state: Synced = { folder, base: old?.folder === folder ? { ...old.base } : {}, changes: old?.changes ?? 0 }
  const before = JSON.stringify(state)

  const files = new Map<string, Files>()
  // Of these there is a file, and no telling what is in it.
  const unread = new Set<string>()
  const note = (id: string) => files.get(id) ?? files.set(id, {}).get(id)!
  const all = await list(root)
  for (const f of all) {
    const id = /^(\d{1,40})\.md$/.exec(f.name)?.[1]
    if (!id) continue
    const got = await text(root, f)
    if (got === undefined) unread.add(id)
    else note(id).live = got
  }
  for (const f of await list(`${root}/${DELETED}`)) {
    const id = /^(\d{1,40})\.md$/.exec(f.name)?.[1]
    if (!id) continue
    const got = await text(`${root}/${DELETED}`, f)
    if (got === undefined) unread.add(id)
    else note(id).deleted = got
  }
  // `<id>-LAPTOP.md`, `<id> (1).md`: the cloud app's own second version of one.
  for (const f of all) {
    const id = /^(\d{1,40})[^\d.].*\.md$/.exec(f.name)?.[1]
    const got = id && (await text(root, f))
    if (!id || got === undefined) continue
    if (got === files.get(id)?.live) await $.fs.remove(`${root}/${f.name}`)
    else {
      const other = copyId(id, got)
      await $.fs.rename(`${root}/${f.name}`, `${root}/${other}.md`)
      note(other).live = got
    }
  }

  const ids = new Set([...files.keys(), ...Object.keys(state.base)])
  for (const key of await $.store.keys()) if (key.startsWith('note:')) ids.add(key.slice(5))
  const typed = (await $.store.get('typed')) as { id: string; at: number } | undefined
  let isNew = false
  // One file that can't be written holds up no other note.
  let failed: unknown
  const settle = async (id: string) => {
    if (unread.has(id)) return
    const held = async () => (await $.store.get(`note:${id}`)) as string | undefined
    const own = await held()
    if (own !== undefined && (await $.store.get(`only:${id}`))) {
      if (state.base[id]) state.base[id] = OFF
      return
    }
    const about = ((await $.store.get(`about:${id}`)) ?? {}) as { goneAt?: number }
    if (own !== undefined && !state.base[id] && isUntouched(own)) return
    const has = files.get(id) ?? {}
    const plan = decide(own === undefined ? undefined : { text: own, isGone: !!about.goneAt }, has, state.base[id])

    if (plan.keep || plan.erase) {
      // Not under someone's hands; the next round has it again.
      if (typed?.id === id && now - typed.at < TYPING_MS) return
      if ((await held()) !== own) return
    }
    if (plan.copy !== undefined) {
      // First, and if there is no room, the file stays as it is.
      const slot = `note:${copyId(id, plan.copy)}`
      if ((await $.store.get(slot)) === undefined) {
        await $.store.set(slot, plan.copy)
        state.changes += 1
      }
    }
    if (plan.keep) {
      await $.store.set(`note:${id}`, plan.keep.text)
      if (plan.keep.isGone !== !!about.goneAt) await $.store.set(`about:${id}`, { ...about, goneAt: plan.keep.isGone ? now : 0 })
      isNew ||= own === undefined
      state.changes += 1
    }
    if (plan.erase) {
      for (const key of ['note', 'about']) await $.store.delete(`${key}:${id}`)
      state.changes += 1
    }
    // What is added goes before what is removed.
    const steps = [[`${root}/${DELETED}/${id}.md`, plan.deleted, has.deleted], [`${root}/${id}.md`, plan.live, has.live]] as const
    for (const [path, value, was] of [...steps].sort((a, b) => Number(a[1] === null) - Number(b[1] === null)))
      if (value !== undefined) await write(path, value, was !== undefined)
    if (plan.base === null) delete state.base[id]
    else if (plan.base) state.base[id] = plan.base
  }
  try {
    for (const id of ids) await settle(id).catch(e => (failed = e))
    // A new computer's own first note, still as it came, once there are others.
    if (isNew)
      for (const key of await $.store.keys()) {
        const id = key.slice(5)
        const own = key.startsWith('note:') && !state.base[id] && (await $.store.get(key))
        if (typeof own === 'string' && own.trim() && isUntouched(own)) await $.store.delete(key)
      }
  } finally {
    if (JSON.stringify(state) !== before || !old) await $.store.set('synced', state)
  }
  if (failed) throw failed
}
