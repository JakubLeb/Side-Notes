import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Look, NoteRow, Scope } from '../types'
import { MAX_CHARS, clean } from './editor'
import { NAMES, builtIn, first, foreign, homeless, languageOf, isComposed, isUntouched, named, parse, request, speak, spoken, t } from './texts'
import type { Key, Texts } from './texts'
import { DELETED, LEASE_MS, MAX_BYTES, OFF, TYPING_MS, copyId, decide, digest, inside } from './sync'
import type { Files, Synced } from './sync'

const PANE = 'side-notes'
const VERSION = '1.4.4' // the manifest has it too
const ISSUES = 'https://github.com/JakubLeb/Side-Notes/issues/new'
const notes = atom({ plugin: 'side-notes', key: 'notes' } as const, [], { shape: 'notes-4' })
// The deleted ones, newest first.
const trash = atom({ plugin: 'side-notes', key: 'trash' } as const, [], { shape: 'trash-1' })
// What is typed over the list of notes.
const query = atom({ plugin: 'side-notes', key: 'query' } as const, '', { shape: 'query-1' })
const open = atom({ plugin: 'side-notes', key: 'open' } as const, '', { shape: 'open-1' })
// The id of the note to delete for good, once that is confirmed, or 'all' in the trash.
const deleting = atom({ plugin: 'side-notes', key: 'deleting' } as const, '', { shape: 'deleting-1' })
// True once the app failed to run the editor: the plain field takes over.
const plain = atom({ plugin: 'side-notes', key: 'plain' } as const, false, { shape: 'plain-1' })
// What is open over the note.
const card = atom({ plugin: 'side-notes', key: 'card' } as const, '', { shape: 'card-1' })
// The texts in a language the model translated them into.
const made = atom({ plugin: 'side-notes', key: 'made' } as const, {}, { shape: 'made-1' })
const LOOK: Look = { size: 'normal', isLoose: false, color: 'text' }
const look = atom({ plugin: 'side-notes', key: 'look' } as const, LOOK, { shape: 'look-1' })
// Whether this conversation has the pane open: it then comes back with it.
const opened = { plugin: 'side-notes', key: 'opened' } as const

const HELP = [
  ['Writing', [
    ['- or 1.', 'at the start of a line begins a list'],
    ['[ ]', 'at the start of a line makes a task; click it when done'],
    ['Enter', 'next item; on an empty one, ends the list'],
    ['Alt+→', 'make an item or a sub-item'],
    ['Alt+←', 'go back one level'],
    ['##', 'at the start of a line makes a heading'],
    ['**…**', 'makes the text between them bold'],
  ]],
  ['Where a note appears', [
    ['Global', 'in every conversation; click to change'],
    ['Project', 'in every conversation in this project folder'],
    ['Only here', 'only in the conversation where you chose it'],
  ]],
  ['Shortcuts', [
    ['Ctrl+Z / Y', 'undo / redo'],
    ['Ctrl+C / X / V', 'copy / cut / paste'],
    ['Ctrl+A', 'select all'],
    ['PgUp / PgDn', 'scroll a page'],
    ['Esc', 'stop editing'],
    ['Right-click', 'on selected text in the chat adds it to the open note'],
    ['/side-notes', 'type it in the chat to open this pane'],
  ]],
] as const
const HELP_ROWS = 27
// The whole pane grows with the note: `text` on buttons, `small` in the help,
// `scale` for what is given in cells. The app has no text size between `heading`
// and `title`, and its own Select keeps one size, so there is none here.
const SIZES = [
  { value: 'small', label: 'Small', text: 'caption', small: 'caption', scale: 0.9 },
  { value: 'normal', label: 'Normal', text: 'body', small: 'footnote', scale: 1 },
  { value: 'large', label: 'Large', text: 'heading', small: 'heading', scale: 1.15 },
  { value: 'huge', label: 'Very large', text: 'title', small: 'title', scale: 1.7 },
] as const
const COLORS = [
  ['text', 'plain'],
  ['suggestion', 'blue'],
  ['success', 'green'],
  ['claude', 'orange'],
  ['merged', 'purple'],
] as const
const OPTIONS_ROWS = 16
const LANGUAGE_ROWS = 22
const SYNC_ROWS = 25
const SYNC_MS = 10_000
// The most notes the list and the trash show at once.
const TRASHED = 6
const AGAIN_MS = 400
const KEPT_MS = 30 * 24 * 60 * 60 * 1000

const icon = (paths: string, fill = 'none') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
const GLOBE = icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
const FOLDER = icon('<path d="M3 6h6l2 2h10v11H3z"/>')
const BUBBLE = icon('<path d="M4 4h16v12h-9l-5 4v-4H4z"/>')
const PIN_SHAPE = '<path d="M12 16v6M8 3h8M9 3v6l-3 4v3h12v-3l-3-4V3"/>'
const PIN = icon(PIN_SHAPE)
const PINNED = icon(PIN_SHAPE, 'currentColor')

// Where a note appears, and where a press on that button takes it next.
const SCOPES = {
  everywhere: { label: 'Global', icon: GLOBE, after: 'project', told: 'This note now appears in every conversation.' },
  project: { label: 'Project', icon: FOLDER, after: 'here', told: 'This note now appears in every conversation in this project.' },
  here: { label: 'Only here', icon: BUBBLE, after: 'everywhere', told: 'This note now appears only in this conversation.' },
} as const satisfies Record<Scope, { label: Key; icon: string; after: Scope; told: Key }>

const slot = (id: string) => `note:${id}`
// The one conversation a note is for, or the one project: an id or a folder. A note
// without this is in all of them.
const only = (id: string) => `only:${id}`
type About = { goneAt?: number; isPinned?: boolean; color?: string }
const about = (id: string) => `about:${id}`
async function aboutOf($: EngineInterface, id: string) {
  return ((await $.store.get(about(id))) ?? {}) as About
}
const bare = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ł/g, 'l')
const titleOf = (text: string) => {
  // Without the marks of a list, a task, a heading and bold text.
  const line = text.split('\n').map(l => l.replace(/^\s*(?:#{1,6}\s+|(?:[-*•]|\d+[.)])(?:\s+|$))?(?:\[[ xX]?\](?:\s+|$))?/, '').replace(/\*\*(.+?)\*\*/g, '$1').trim()).find(Boolean) ?? t('New note')
  return line.length > 24 ? `${[...line].slice(0, 23).join('')}…` : line
}
// What the store had no room for: kept here until there is some.
const unsaved = new Map<string, string>()
async function textOf($: EngineInterface, id: string) {
  const held = unsaved.get(id) ?? (await $.store.get(slot(id)))
  return typeof held === 'string' ? held : ''
}

async function put($: EngineInterface, key: string, value: unknown, isTold = true) {
  try {
    await $.store.set(key, value as never)
    return true
  } catch {
    if (isTold) $.ui.toast(t('Could not save. Delete some old notes and empty the trash.'))
    return false
  }
}

// The texts of notes this conversation has shown or saved. Another one in the store
// came from another computer, or another conversation here.
const known = new Map<string, Set<string>>()
const know = (id: string, text: string) => {
  const of = known.get(id) ?? new Set()
  known.set(id, of.add(digest(text)))
  if (of.size > 100) of.delete(of.values().next().value!)
}
let last = { id: '', text: '' }
let typedAt = 0

/** What the text about to be saved never saw becomes a note of its own. */
async function keepBoth($: EngineInterface, id: string, text: string) {
  const other = copyId(id, text)
  if (!(await put($, slot(other), text))) return
  await update($, notes, list => (list.some(n => n.id === other) ? list : [...list, { id: other, title: titleOf(text), scope: 'everywhere' as const, isPinned: false, color: 'text' }]))
  $.ui.toast(t('Changed in two places: both versions are kept.'))
}

async function save($: EngineInterface, id: string, text: string) {
  // A late post of a note just deleted must not bring it back.
  if (!(await read($, notes)).some(n => n.id === id)) return
  // A drag over the text posts it at every letter.
  const held = await textOf($, id)
  if (text === held && !unsaved.has(id)) return
  if ((await read($, look)).folder) {
    if (known.has(id) && !known.get(id)!.has(digest(held)) && !isUntouched(held)) await keepBoth($, id, held)
    know(id, text)
    const now = await $.clock.now()
    // The other conversations' rounds go by it.
    if (now - typedAt > 3000) {
      typedAt = now
      await put($, 'typed', { id, at: now }, false)
    }
  }
  last = { id, text }
  // Told once, not at every letter.
  if (await put($, slot(id), text, unsaved.size === 0)) unsaved.delete(id)
  else unsaved.set(id, text)
}

async function retitle($: EngineInterface, id: string) {
  const title = titleOf(await textOf($, id))
  if ((await read($, notes)).every(n => n.id !== id || n.title === title)) return
  await update($, notes, list => list.map(n => (n.id === id ? { ...n, title } : n)))
}

let fault = 'none'
/** For whoever mends the plugin, so in English: nothing a person wrote is in it. */
async function report($: EngineInterface) {
  const { size, isLoose, isPlain, lang } = await read($, look)
  return [
    `Side Notes ${VERSION} on ${platform}`,
    `Size: ${size}, spacing: ${isLoose ? 'wider' : 'regular'}, simple text field: ${isPlain ?? 'by language'}, language: ${lang ?? 'system'}`,
    `Notes: ${(await read($, notes)).length}, in the trash: ${(await read($, trash)).length}, not saved: ${unsaved.size}`,
    `Sync: ${(await read($, look)).folder ? syncFault || 'on' : 'off'}`,
    `Last error: ${fault}`,
  ].join('\n')
}

/** A new report on GitHub, filled in; the person reads it there and sends it. An address holds 2048 characters. */
const issue = (what: string) => `${ISSUES}?body=${encodeURIComponent(`What happened:\n\n\n---\n${[...what].slice(0, 600).join('')}`).slice(0, 1900).replace(/%[^%]{0,1}$/, '')}`

async function mark($: EngineInterface, id: string, change: About, isTold = true) {
  return put($, about(id), { ...(await aboutOf($, id)), ...change }, isTold)
}

/** On the note's row in the list. */
async function label($: EngineInterface, id: string, change: { isPinned: boolean } | { color: string }) {
  if (await mark($, id, change)) await update($, notes, list => list.map(n => (n.id === id ? { ...n, ...change } : n)))
}

async function syncedOf($: EngineInterface) {
  return (await $.store.get('synced')) as Synced | undefined
}

// What was read, by path: read again once its time or size is another.
const seen = new Map<string, { stamp: string; text: string }>()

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
    const stamp = `${file.mtimeMs} ${file.size}`
    const was = seen.get(path)
    if (was?.stamp === stamp) return was.text
    const got = await $.fs.read(path).catch(() => undefined)
    if (got === undefined) return undefined
    const cleaned = got === '\n' ? '' : clean(got)
    seen.set(path, { stamp, text: cleaned })
    return cleaned
  }
  // In one step: another conversation or the cloud app must not read half of it.
  const write = async (dir: string, id: string, value: string | null, isThere: boolean) => {
    if (value === null) return isThere ? $.fs.remove(`${dir}/${id}.md`) : undefined
    await $.fs.write(`${dir}/${id}.tmp`, value || '\n')
    await $.fs.rename(`${dir}/${id}.tmp`, `${dir}/${id}.md`)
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
    const steps = [[`${root}/${DELETED}`, plan.deleted, has.deleted], [root, plan.live, has.live]] as const
    for (const [dir, value, was] of [...steps].sort((a, b) => Number(a[1] === null) - Number(b[1] === null)))
      if (value !== undefined) await write(dir, id, value, was !== undefined)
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

let syncFault = ''
let syncedAt = 0
let isSyncing = false
let changes = -1
// The open note's text came from another computer: `from` is the one it replaces.
let pulled: { n: number; from: string } | undefined
async function sync($: EngineInterface) {
  const { folder } = await read($, look)
  if (!folder || isSyncing) return
  isSyncing = true
  const before = `${syncFault}${Math.floor(syncedAt / 60_000)}`
  try {
    await round($, folder)
    syncFault = ''
    syncedAt = await $.clock.now()
  } catch (e) {
    // Its code alone: the message has the folder's path.
    syncFault = /\bE[A-Z]{3,}\b/.exec(String(e))?.[0] ?? 'failed'
  } finally {
    isSyncing = false
  }
  // Another conversation's round changes the notes here too.
  const now = (await syncedOf($))?.changes ?? 0
  if (now !== changes) {
    changes = now
    await load($)
    const id = await read($, open)
    const text = await textOf($, id)
    if (last.id === id && last.text !== text) pulled = { n: (pulled?.n ?? 0) + 1, from: last.text }
    $.ui.invalidate('ui.render')
  } else if (before !== `${syncFault}${Math.floor(syncedAt / 60_000)}` && (await read($, card)) === 'sync') $.ui.invalidate('ui.render')
}
let isTicking = false
function tick($: EngineInterface) {
  if (isTicking) return
  isTicking = true
  $.clock.every(SYNC_MS, async () => {
    if ((await $.ui.panes()).some(p => p.id === PANE)) await sync($)
  })
}

// Where the known cloud apps keep their folder, as `OneDrive - Company` too.
async function clouds($: EngineInterface) {
  const home = ((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')))?.replace(/\\/g, '/')
  if (!home) return []
  const names = (await $.fs.list(home).catch(() => [])).filter(f => f.kind !== 'file').map(f => f.name)
  const all = names.filter(name => /^(?:OneDrive|Dropbox|Google Drive|iCloudDrive)(?: .+)?$/.test(name)).map(name => `${home}/${name}`)
  const icloud = `${home}/Library/Mobile Documents/com~apple~CloudDocs`
  return (await $.fs.exists(icloud).catch(() => false)) ? [...all, icloud] : all
}
let offered: string[] = []
const nameOf = (path: string) => (path.endsWith('com~apple~CloudDocs') ? 'iCloud Drive' : path.split(/[\\/]/).filter(Boolean).at(-1)!)

async function connect($: EngineInterface, typed: string) {
  // As Windows copies a path: in quotes.
  const path = typed.trim().replace(/^(["'])(.*)\1$/, '$2').trim()
  if (!path) return
  // Not a network's: the app doesn't open those.
  if (!/^(?:[A-Za-z]:[\\/]|\/(?!\/))/.test(path)) return $.ui.toast(t('Type the full path of a folder on this computer.'))
  if ((await $.fs.stat(path).catch(() => null))?.kind !== 'dir') return $.ui.toast(t('This folder does not exist.'))
  await restyle($, { folder: path })
  tick($)
  await sync($)
  $.ui.toast(t(syncFault ? 'Could not sync. Is the folder still there?' : 'Syncing is on.'))
}

async function disconnect($: EngineInterface) {
  await restyle($, { folder: undefined })
  $.ui.toast(t('Syncing is off. The files stay in the folder.'))
}

// What is selected in the open note.
let picked: { id: string; from: number; to: number } | undefined
function pick($: EngineInterface, now: typeof picked) {
  const isNews = !now !== !picked
  picked = now
  if (isNews) $.ui.invalidate('ui.render')
}

async function send($: EngineInterface) {
  const id = await read($, open)
  await retitle($, id)
  const all = await textOf($, id)
  const text = (picked?.id === id ? all.slice(picked.from, picked.to) : all).trim()
  if (!text) return $.ui.toast(t('The note is empty.'))
  // Resolves once the chat is idle, which may take a while: not awaited.
  void $.prompt.submit({ text, asUser: true, consent: t('“Send to chat” was pressed') }).catch(() => $.ui.toast(t('The note could not be sent.')))
  $.ui.toast(t('Sent. If Claude is working, the note waits its turn.'))
}

async function show($: EngineInterface, id: string) {
  await retitle($, await read($, open))
  await update($, open, () => id)
  await update($, deleting, () => '')
  pick($, undefined)
  // Ready to type in; where the app refuses, a click does it.
  void $.ui.focus({ requestId: PANE, key: `page:${id}` }).catch(() => undefined)
}

async function add($: EngineInterface) {
  // One empty note is enough.
  for (const n of await read($, notes)) if (!(await textOf($, n.id)).trim()) return show($, n.id)
  const id = String(await $.clock.now())
  // Where there are no notes: a title, the caret under it.
  const text = (await read($, notes)).length === 0 ? first() : ''
  if (!(await put($, slot(id), text))) return
  await update($, notes, list => [...list, { id, title: titleOf(text), scope: 'everywhere' as const, isPinned: false, color: 'text' }])
  await show($, id)
}

async function restyle($: EngineInterface, change: Partial<Look>) {
  await update($, look, l => ({ ...l, ...change }))
  await put($, 'look', await read($, look))
}

let platform = 'unknown'
async function listen($: EngineInterface) {
  platform = (await $.session.info()).platform ?? 'unknown'
  const style = { ...LOOK, ...((await $.store.get('look')) as Partial<Look> | undefined) }
  const texts = ((style.lang && (await $.store.get(`texts:${style.lang}`))) || {}) as Texts
  await update($, look, () => style)
  await update($, made, () => texts)
  speak(style.lang, texts)
  if (style.folder) tick($)
}

async function talk($: EngineInterface, lang: string) {
  await restyle($, { lang })
  await update($, card, is => (is === 'language' ? 'options' : is))
  await load($)
  void $.ui.open({ id: PANE, title: t('Notes') })
}

let isTranslating = false
/** Into any language, by the model: once, on a press, the note stays out of it. */
async function translate($: EngineInterface, typed: string) {
  const name = typed.trim().toLowerCase()
  if (!name || isTranslating) return
  const found = languageOf(name)
  const known = builtIn(name) ?? (found && builtIn(found.lang))
  if (known) return talk($, known)
  if (!found) return $.ui.toast(t('Unknown language. Check the spelling.'))
  const { lang, english } = found
  isTranslating = true
  try {
    if (!(await $.store.get(`texts:${lang}`))) {
      $.ui.toast(t('Translating, this takes a moment…'))
      const got = await $.model.complete({ model: 'haiku', prompt: request(english), maxTokens: 8000, timeoutMs: 90_000 })
      const texts = got.isAnswered ? parse(got.text) : null
      if (!texts) return $.ui.toast(t('Could not translate. Please try again.'))
      await $.store.set(`texts:${lang}`, texts)
    }
    await talk($, lang)
  } catch {
    $.ui.toast(t('Could not translate. Please try again.'))
  } finally {
    isTranslating = false
  }
}

// The project's folder; a worktree's is its repository's.
async function projectOf($: EngineInterface) {
  const root = (await $.session.repo().catch(() => null))?.root ?? (await $.session.root())
  return platform === 'windows' ? root.replace(/\\/g, '/').toLowerCase() : root
}

async function erase($: EngineInterface, id: string) {
  for (const key of [slot, only, about]) await $.store.delete(key(id))
  unsaved.delete(id)
}

async function load($: EngineInterface) {
  await listen($)
  const list: NoteRow[] = []
  const gone: { id: string; title: string; goneAt: number }[] = []
  const here = await $.session.id()
  const now = await $.clock.now()
  let project: string | undefined
  for (const key of await $.store.keys()) {
    if (!key.startsWith('note:')) continue
    const id = key.slice(5)
    const { goneAt, isPinned = false, color = 'text' } = await aboutOf($, id)
    if (goneAt && now - goneAt > KEPT_MS) {
      await erase($, id)
      continue
    }
    const title = titleOf(await textOf($, id))
    if (goneAt) {
      gone.push({ id, title, goneAt })
      continue
    }
    const kept = await $.store.get(only(id))
    if (kept && kept !== here) project ??= await projectOf($)
    if (kept && kept !== here && kept !== project) continue
    list.push({ id, title, scope: !kept ? 'everywhere' : kept === here ? 'here' : 'project', isPinned, color })
  }
  await update($, trash, () => gone.sort((a, b) => b.goneAt - a.goneAt).map(({ id, title }) => ({ id, title })))
  // One empty note is no note yet.
  if (list.length === 1 && isUntouched(await textOf($, list[0]!.id))) {
    await $.store.set(slot(list[0]!.id), first())
    list[0]!.title = titleOf(first())
  }
  await update($, notes, () => list)
  if (list.length === 0) return add($)
  await update($, open, id => (list.some(n => n.id === id) ? id : list.at(-1)!.id))
}

// ponytail: a note kept for one conversation or project stays in the store, unseen,
// once that is gone; list those somewhere if anyone misses one.
async function place($: EngineInterface, id: string, scope: Scope) {
  if (scope === 'everywhere') await $.store.delete(only(id))
  else if (!(await put($, only(id), scope === 'here' ? await $.session.id() : await projectOf($)))) return
  await update($, notes, list => list.map(n => (n.id === id ? { ...n, scope } : n)))
  $.ui.toast(t(SCOPES[scope].told))
}

async function leave($: EngineInterface, id: string) {
  await update($, notes, list => list.filter(n => n.id !== id))
  const left = await read($, notes)
  if (left.length === 0) return add($)
  if ((await read($, open)) === id) await show($, left.at(-1)!.id)
}

async function remove($: EngineInterface, id: string) {
  const text = await textOf($, id)
  // An empty note has nothing to lose.
  if (isUntouched(text)) {
    await erase($, id)
    return leave($, id)
  }
  // No room even to mark it: then only for good, once asked.
  if (!(await mark($, id, { goneAt: await $.clock.now() }, false))) return update($, deleting, () => id)
  await update($, trash, list => [{ id, title: titleOf(text) }, ...list])
  await leave($, id)
  $.ui.toast(t('Moved to the trash for 30 days.'))
}

/** For good: one note, or all in the trash. */
async function purge($: EngineInterface, id: string) {
  const ids = id === 'all' ? (await read($, trash)).map(n => n.id) : [id]
  for (const one of ids) await erase($, one)
  await update($, trash, list => list.filter(n => !ids.includes(n.id)))
  await update($, deleting, () => '')
  // Now there may be room for these.
  for (const [other, text] of [...unsaved]) if (await put($, slot(other), text, false)) unsaved.delete(other)
  await leave($, id)
}

async function restore($: EngineInterface, id: string) {
  if (!(await mark($, id, { goneAt: 0 }))) return
  await load($)
  const isHere = async () => (await read($, notes)).some(n => n.id === id)
  if (!(await isHere())) {
    // It was for another conversation or project: it would not be seen here.
    await $.store.delete(only(id))
    await load($)
  }
  await update($, card, () => '')
  if (await isHere()) await show($, id)
}

/** From the chat's right-click menu, to the end of the open note. */
async function append($: EngineInterface, added: string) {
  await load($)
  const id = await read($, open)
  const held = await textOf($, id)
  know(id, held)
  const text = held.trimEnd()
  const all = `${text}${text && '\n\n'}${clean(added).trim()}\n`
  if (all.length > MAX_CHARS) return $.ui.toast(`${t('Maximum characters per note:')} ${MAX_CHARS}`)
  await save($, id, all)
  if (unsaved.has(id)) return
  await retitle($, id)
  $.ui.invalidate('ui.render')
  $.ui.toast(`${t('Added to the note:')} ${titleOf(all)}`)
}

// What reads the clipboard: the first that has text. Git's cat takes 80 ms,
// PowerShell 500 ms.
// Each command in full in its call, for whoever checks what the plugin runs. Not from
// the project's folder: a program there must not pass for one of these. The locale:
// cat and pbpaste answer in it.
async function clipboard($: EngineInterface) {
  let last: string | undefined
  const isText = (ran: { exitCode: number | null; stdout: string } | null) => {
    if (ran?.exitCode !== 0) return false
    last = clean(ran.stdout)
    return last !== '' && !last.includes('\ufffd')
  }
  if (platform === 'windows' && isText(await $.process.run(['C:/Program Files/Git/usr/bin/cat.exe', '/dev/clipboard'], { cwd: '/', env: { LC_ALL: 'en_US.UTF-8' }, timeoutMs: 10_000 }).catch(() => null))) return last!
  if (platform === 'windows' || platform === 'wsl')
    isText(await $.process.run(['powershell.exe', '-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;[Console]::Out.Write((Get-Clipboard -Raw))'], { cwd: '/', timeoutMs: 10_000 }).catch(() => null))
  else if (platform === 'macos') isText(await $.process.run(['/usr/bin/pbpaste'], { cwd: '/', env: { LC_ALL: 'en_US.UTF-8' }, timeoutMs: 10_000 }).catch(() => null))
  else if (!isText(await $.process.run(['wl-paste', '--no-newline', '--type', 'text'], { cwd: '/', timeoutMs: 10_000 }).catch(() => null)))
    isText(await $.process.run(['xclip', '-selection', 'clipboard', '-o'], { cwd: '/', timeoutMs: 10_000 }).catch(() => null))
  if (last === undefined) throw new Error('no program here reads the clipboard')
  return last
}

let isSmall = false // minimized in the desktop app
// The pane has the keyboard but the note doesn't: a button or an empty spot was
// clicked. The app only says which pane has it.
let isResting = false
let wasFocused = false
let leftAt = 0
let asks = 0
let stops = 0

// The desktop app's window forgets the panes at a Stop, while the engine still
// has them open, and it hears of one again only when something about it changes:
// here the rows, which only a terminal goes by.
async function showAgain($: EngineInterface, isStopped: boolean) {
  const pane = (await $.ui.panes()).find(p => p.id === PANE)
  // Gone from the list: the person closed it. Focused: they are typing in it.
  if (!pane || (pane.isFocused && !isStopped)) return
  if (!(await $.session.surfaces()).includes('desktop')) return
  asks += 1
  await $.ui.open({
    id: PANE,
    title: t('Notes'),
    rows: 30 + (asks % 10),
    ...(isSmall && { placement: 'widget' as const }),
  })
  // What the app puts back is its last drawing, older than what was typed since.
  $.ui.invalidate('ui.render')
}

// A /clear or a resume puts another conversation under the open pane.
async function rejoin($: EngineInterface) {
  if (!(await $.ui.panes()).some(p => p.id === PANE)) return
  await load($)
  await $.state.set(opened, true, { lasts: 'transcript' })
  await sync($)
}

async function showAfterStop($: EngineInterface) {
  stops += 1
  const mine = stops
  // The app may forget twice: at the click, and as it puts an unanswered
  // message back in the prompt box.
  for (const ms of [100, 300, 600, 1000, 2000]) {
    await $.clock.sleep(ms)
    if (mine !== stops) return
    await showAgain($, true)
  }
}

function rest($: EngineInterface, is: boolean) {
  if (isResting === is) return
  isResting = is
  $.ui.invalidate('ui.render')
}

// These rows of the list leave it open.
const isInList = (element: string) => element === 'notes' || element.startsWith('pin:')
async function unlist($: EngineInterface) {
  await update($, card, is => (is === 'list' ? '' : is))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await listen($)
    await $.command.register({ name: PANE, description: t('Open the notes pane') })
    if ((await $.state.get(opened)).value) {
      await load($)
      void $.ui.open({ id: PANE, title: t('Notes') })
    }
    return next(e)
  })

  // Not awaited: a Stop must not wait for this.
  on('session.stop', async ($, e, next) => {
    void showAfterStop($).catch(() => undefined)
    return next(e)
  })

  // A message taken back clears the panes too, and raises only this.
  on('session.state', async ($, e, next) => {
    void showAgain($, false).catch(() => undefined)
    return next(e)
  })

  on('session.load', async ($, e, next) => {
    const done = await next(e)
    void rejoin($).catch(() => undefined)
    return done
  })

  // Back in this chat from another one: the app shows its last drawing.
  on('session.attach', async ($, e, next) => {
    const attached = await next(e)
    $.ui.invalidate('ui.render')
    return attached
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    const done = await next(e)
    // The last words typed go out too.
    void sync($).catch(() => undefined)
    if (e.origin.kind === 'person') await $.state.set(opened, false, { lasts: 'transcript' })
    return done
  })

  on('command.run', { command: PANE }, async ($, e) => {
    await load($)
    // Also where the pane does not draw.
    if (e.args.trim() === 'report') await sync($)
    if (e.args.trim() === 'report') return { text: await report($) }
    await $.state.set(opened, true, { lasts: 'transcript' })
    await $.ui.open({ id: PANE, title: t('Notes') })
    await showAgain($, true)
    void sync($).catch(() => undefined)
    return { text: t('Notes opened.') }
  })

  on('ui.press', async ($, e, next) => {
    rest($, true)
    const done = await next(e)
    if (!isInList(e.element)) await unlist($)
    return done
  })
  on('ui.focus', async ($, e, next) => {
    if (e.element && !e.element.startsWith('page:')) rest($, true)
    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    const data = e.data as { text?: unknown; copy?: unknown; paste?: unknown; left?: unknown; back?: unknown; away?: unknown; isFull?: unknown; pick?: unknown } | null
    const id = e.element.replace(/^page:/, '')
    if (data?.away === true || data?.back === true) await unlist($)
    if (data?.away === true) {
      rest($, true)
      return {}
    }
    if (data?.back === true) rest($, false)
    if (typeof data?.text === 'string') await save($, id, data.text)
    if (Array.isArray(data?.pick) && id === (await read($, open))) {
      const [from, to] = data.pick as [number, number]
      pick($, from === to ? undefined : { id, from, to })
    }
    if (typeof data?.text !== 'string') return data?.back === true || data?.pick ? {} : next(e)
    if (data.left === true) await retitle($, id)
    if (data.isFull === true) $.ui.toast(`${t('Maximum characters per note:')} ${MAX_CHARS}`)
    if (data.copy) {
      const copied = Array.isArray(data.copy) ? data.text.slice(data.copy[0], data.copy[1]) : String(data.copy)
      const { isCopied } = await $.ui.copy({ text: copied, surface: e.surface })
      if (!isCopied) $.ui.toast(t('Could not copy.'))
    }
    if (typeof data.paste === 'number') {
      try {
        const text = await clipboard($)
        if (data.text.length + text.length > MAX_CHARS)
          $.ui.toast(`${t('Maximum characters per note:')} ${MAX_CHARS}`)
        // These replace all the props; the person just pressed a key here.
        return { props: { text: data.text, isFocused: true, hasPane: true, look: await read($, look), hint: t('Click and write...'), isMac: platform === 'macos', paste: { n: data.paste, text } } }
      } catch {
        $.ui.toast(t('Could not read the clipboard.'))
      }
    }
    return {}
  })

  // The desktop app's right-click menu on something in the chat.
  on('ui.render', { component: 'ContextMenu' }, ($, e, next) => {
    const text = e.props.selection?.text ?? e.props.code?.text
    if (!text?.trim()) return next(e)
    const { Button } = $.ui.resolve(e)
    return <Button key="append" onPress={() => append($, text)}>{t('Add to notes')}</Button>
  })

  on('ui.fault', async ($, e, next) => {
    // Reports are public: no name of a person's folder.
    fault = homeless(`${e.element.replace(/:.*/, '')}: ${e.reason}`).slice(0, 500)
    $.ui.log(`${e.element}: ${e.reason}`)
    if (e.element.startsWith('page:')) await update($, plain, () => true)
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Text, Button, Input, Link } = table
    const list = await read($, notes)
    const id = await read($, open)
    const doomed = await read($, deleting)
    const isAsking = doomed !== ''
    const gone = await read($, trash)
    const shown = await read($, card)
    const style = await read($, look)
    // The editor hears single keys, not letters put together by the system.
    const isSimple = style.isPlain ?? isComposed()
    speak(style.lang, await read($, made))
    const isOptions = shown === 'options' || shown === 'language' || shown === 'sync'
    const wanted = style.lang ? undefined : foreign()
    // A language the model made is in the list while it is the one in use.
    const languages = NAMES.some(([code]) => code === spoken()) ? NAMES : [...NAMES, [spoken(), spoken()] as const]
    const at = Math.max(0, SIZES.findIndex(s => s.value === style.size))
    const size = SIZES[at]!
    // Larger text also takes more lines.
    const cardRows = size.scale ** 1.5 * (shown === 'help' ? HELP_ROWS : shown === 'options' ? OPTIONS_ROWS : shown === 'language' ? LANGUAGE_ROWS : shown === 'sync' ? SYNC_ROWS : shown === 'trash' ? 5 + 2 * Math.min(gone.length, TRASHED + 1) : 0)
    const say = (what: string) => <Text size={size.text}>{what}</Text>
    const now = list.find(n => n.id === id)
    const title = now?.title ?? ''
    const scope = SCOPES[now?.scope ?? 'everywhere']
    const text = id ? await textOf($, id) : ''
    if (style.folder) know(id, text)
    last = { id, text }
    // The simple field takes any length, the editor's props don't.
    const isPlain = (await read($, plain)) || isSimple || text.length > MAX_CHARS
    const isPicked = !isPlain && picked?.id === id
    isSmall = e.props.placement === 'widget'
    // A click on the pane's own margin takes the keyboard away and gives it back
    // as the button comes up: that is no click in the note.
    if (e.props.isFocused !== wasFocused) {
      wasFocused = e.props.isFocused
      const now = await $.clock.now()
      if (!wasFocused) leftAt = now
      isResting = wasFocused && (isResting || now - leftAt < AGAIN_MS)
    }
    const isTyping = e.props.isFocused && !isResting
    // A click that brings the keyboard to the note is all the app tells of it.
    const isListed = shown === 'list' && !isTyping
    // It reaches over the gap to the note.
    const away = (key: string, gap: { marginTop: number } | { marginBottom: number }) => (
      <Box width={0} flexGrow={1} alignSelf={'marginTop' in gap ? 'flex-end' : 'flex-start'} {...gap}>
        {'Client' in table && (
          <table.Client key={key} module="./away.tsx" props={{ hasPane: e.props.isFocused }} width="100%" height={2} />
        )}
      </Box>
    )
    // The whole tree is as tall as the pane and the note takes what the bars
    // leave: a button is taller than a row of text, so rows can't be counted.
    const rows = Math.max(10, e.props.scroll.bodyRows)
    // The list: the pinned first, then the newest, as many as there is room for.
    const typed = bare((await read($, query)).trim())
    const found: NoteRow[] = []
    if (isListed) for (const n of list) if (!typed || bare(await textOf($, n.id)).includes(typed)) found.unshift(n)
    found.sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
    const room = Math.max(3, Math.floor((rows - 9) / (1.8 * size.scale)))
    const more = (all: number, fit: number) => all > fit && <Text size={size.small} dimColor>{`${t('Not shown:')} ${all - fit}`}</Text>
    const swatches = (what: Key, key: string, now: string, set: (color: string) => Promise<unknown>) => (
      <Box flexDirection="row" alignItems="center" justifyContent="space-between">
        {say(t(what))}
        <Box flexDirection="row" gap="xs">
          {COLORS.map(([color, name]) => (
            <Button key={`${key}:${color}`} plain label={`${t(what)}: ${t(name)}`} onPress={() => set(color)}>
              <Box width={3.2 * size.scale} height={1.2 * size.scale} padding={0} alignItems="center" justifyContent="center" borderStyle="round" borderColor="promptBorder" backgroundColor={color}>
                <Text size={size.text} color="inverseText">{now === color ? '✓' : ' '}</Text>
              </Box>
            </Button>
          ))}
        </Box>
      </Box>
    )
    if (isSmall) return <Text maxLines={Math.max(1, e.props.scroll.bodyRows)}>{text.trim() || titleOf('')}</Text>

    const page =
      'Client' in table && !isPlain ? (
        <Box mono flexDirection="column" flexGrow={1}>
          <table.Client key={`page:${id}`} module="./page.tsx" props={{ text, isFocused: isTyping, hasPane: e.props.isFocused, look: style, hint: t('Click and write...'), isMac: platform === 'macos', ...(pulled && { pulled }) }} width="100%" flexGrow={1} />
        </Box>
      ) : (
        <Input
          key={`plain:${id}`}
          rows={Math.max(4, Math.floor(rows - 10 - cardRows))}
          value={text}
          placeholder={t('Write here...')}
          submitLabel={t('new line')}
          onInput={value => void save($, id, value)}
          onSubmit={async value => {
            await save($, id, `${value}\n`)
            $.ui.invalidate('ui.render')
          }}
        />
      )

    // No fragments below: the engine makes a column of one.
    return (
      <Box flexDirection="column" height={rows} gap="sm">
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Box flexDirection="row" flexWrap="wrap" gap="xs">
            {id !== '' && (
              <Button key="notes" label={`${t('List of notes')}: ${title}`} onPress={async () => {
                await update($, query, () => '')
                await update($, card, () => (isListed ? '' : 'list'))
              }}>
                {say(`${title} ${isListed ? '▴' : '▾'}`)}
              </Button>
            )}
            <Button key="scope" plain label={t(scope.label)} onPress={() => place($, id, scope.after)}>
              <Box flexDirection="row" alignItems="center" gap="xs" height={1.6} paddingX="sm" paddingY={0} borderStyle="round" borderColor="promptBorder">
                {'Svg' in table && <table.Svg source={scope.icon} alt="" width={16 * size.scale} height={16 * size.scale} />}
                {say(t(scope.label))}
              </Box>
            </Button>
          </Box>
          {away('away-top', { marginBottom: -0.4 })}
          <Button key="add" label={t('+ New')} onPress={() => add($)}>{say(t('+ New'))}</Button>
        </Box>
        {wanted && (
          <Box flexDirection="column" flexShrink={0} gap="xs" borderStyle="round" backgroundColor="userMessageBackground">
            {say(`${t('Translate this pane into your language?')} (${wanted})`)}
            <Box flexDirection="row" flexWrap="wrap" gap="xs">
              <Button key="translate" label={t('Translate')} variant="primary" onPress={() => translate($, wanted)}>{say(t('Translate'))}</Button>
              <Button key="keep" label={t('Keep English')} onPress={() => talk($, 'en')}>{say(t('Keep English'))}</Button>
            </Box>
          </Box>
        )}
        {isOptions && (
          <Box flexDirection="column" flexShrink={0} gap="xs" borderStyle="round" backgroundColor="userMessageBackground">
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              {say(t('Size'))}
              <Box flexDirection="row" alignItems="center" gap="sm">
                <Button key="smaller" label={t('Smaller')} dimColor={at === 0} onPress={() => restyle($, { size: SIZES[Math.max(0, at - 1)]!.value })}>{say('−')}</Button>
                {say(t(size.label))}
                <Button key="larger" label={t('Larger')} dimColor={at === SIZES.length - 1} onPress={() => restyle($, { size: SIZES[Math.min(SIZES.length - 1, at + 1)]!.value })}>{say('+')}</Button>
              </Box>
            </Box>
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              {say(t('Line spacing'))}
              <Button key="loose" label={t(style.isLoose ? 'Wider' : 'Regular')} onPress={() => restyle($, { isLoose: !style.isLoose })}>
                {say(t(style.isLoose ? 'Wider' : 'Regular'))}
              </Button>
            </Box>
            {swatches('Title color', 'color', style.color, color => restyle($, { color }))}
            {swatches('Color on the list', 'tag', now?.color ?? 'text', color => label($, id, { color }))}
            <Box flexDirection="column">
              <Box flexDirection="row" alignItems="center" justifyContent="space-between">
                {say(t('Simple text field'))}
                <Button key="simple" label={`${t('Simple text field')}: ${t(isSimple ? 'On' : 'Off')}`} onPress={() => restyle($, { isPlain: !isSimple })}>{say(t(isSimple ? 'On' : 'Off'))}</Button>
              </Box>
              <Text size={size.small} dimColor>{t('For Chinese, Japanese and Korean, or when accents do not come out right.')}</Text>
            </Box>
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              {say(t('Language'))}
              <Button key="language" label={t('Language')} onPress={() => update($, card, is => (is === 'language' ? 'options' : 'language'))}>
                {say(`${languages.find(([code]) => code === spoken())![1]} ${shown === 'language' ? '▴' : '▾'}`)}
              </Button>
            </Box>
            {shown === 'language' && (
              <Box flexDirection="row" flexWrap="wrap" gap="xs">
                {languages.map(([code, name]) => (
                  <Button key={`lang:${code}`} label={name} onPress={() => talk($, code)}>{say(`${code === spoken() ? '✓ ' : ''}${name}`)}</Button>
                ))}
              </Box>
            )}
            {shown === 'language' && (
              <Input key="other" placeholder={t('Another language, e.g. Nederlands')} submitLabel={t('translate')} onSubmit={typed => void translate($, typed)} />
            )}
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              {say(t('Sync'))}
              <Button key="sync" label={`${t('Sync')}: ${t(style.folder ? 'On' : 'Off')}`} onPress={async () => {
                offered = style.folder ? [] : await clouds($)
                await update($, card, is => (is === 'sync' ? 'options' : 'sync'))
              }}>
                {say(`${t(style.folder ? 'On' : 'Off')} ${shown === 'sync' ? '▴' : '▾'}`)}
              </Button>
            </Box>
            {shown === 'sync' && (
              <Text size={size.small} dimColor>{t('Global notes are kept as text files in this folder. Your cloud app (OneDrive, Dropbox...) takes them to your other computers.')}</Text>
            )}
            {shown === 'sync' && style.folder && (
              <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
                <Box flexDirection="column" flexShrink={1}>
                  <Text size={size.small}>{style.folder}</Text>
                  <Text size={size.small} dimColor={!syncFault} {...(syncFault && { color: 'error' as const })}>
                    {syncFault ? t('Could not sync. Is the folder still there?') : `${t('Last synced:')} ${syncedAt ? new Date(syncedAt).toLocaleTimeString(spoken(), { hour: '2-digit', minute: '2-digit' }) : '…'}`}
                  </Text>
                </Box>
                <Button key="unsync" label={t('Turn off')} onPress={() => disconnect($)}>{say(t('Turn off'))}</Button>
              </Box>
            )}
            {shown === 'sync' && !style.folder && offered.length > 0 && (
              <Box flexDirection="row" flexWrap="wrap" gap="xs">
                {offered.map(path => (
                  <Button key={`cloud:${path}`} label={path} onPress={() => connect($, path)}>{say(nameOf(path))}</Button>
                ))}
              </Box>
            )}
            {shown === 'sync' && !style.folder && (
              <Input key="folder" placeholder={t('Or the path of another folder')} submitLabel={t('turn on')} onSubmit={typed => void connect($, typed)} />
            )}
          </Box>
        )}
        {shown === 'trash' && (
          <Box flexDirection="column" flexShrink={0} gap="xs" borderStyle="round" backgroundColor="userMessageBackground">
            <Box flexDirection="row" alignItems="center" justifyContent="space-between">
              <Text size={size.text} weight="semibold">{t('Trash')}</Text>
              <Button key="close" plain dimColor label={t('Close')} onPress={() => update($, card, () => '')}>{say(t('Close'))}</Button>
            </Box>
            <Text size={size.small} dimColor>{t(gone.length > 0 ? 'Deleted notes stay here for 30 days.' : 'The trash is empty.')}</Text>
            {gone.slice(0, TRASHED).map(n => (
              <Box key={`gone:${n.id}`} flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
                <Box flexShrink={1}><Text size={size.text} maxLines={1}>{n.title}</Text></Box>
                <Box flexDirection="row" flexShrink={0} gap="xs">
                  <Button key={`restore:${n.id}`} label={`${t('Restore')}: ${n.title}`} onPress={() => restore($, n.id)}>{say(t('Restore'))}</Button>
                  <Button key={`purge:${n.id}`} plain dimColor label={`${t('Delete for good')}: ${n.title}`} onPress={() => update($, deleting, () => n.id)}>{say('✕')}</Button>
                </Box>
              </Box>
            ))}
            {more(gone.length, TRASHED)}
            {gone.length > 0 && (
              <Box flexDirection="row"><Button key="empty" label={t('Empty trash')} onPress={() => update($, deleting, () => 'all')}>{say(t('Empty trash'))}</Button></Box>
            )}
          </Box>
        )}
        {shown === 'help' && (
          <Box flexDirection="column" flexShrink={0} gap="xs" borderStyle="round" backgroundColor="userMessageBackground">
            <Box flexDirection="row" flexWrap="wrap" alignItems="center" justifyContent="flex-end" gap="sm">
              <Link href={issue(await report($))}>{say(t('Report a problem'))}</Link>
              <Button key="report" label={t('Copy report')} onPress={async press => {
                const { isCopied } = await $.ui.copy({ text: await report($), surface: press.surface })
                $.ui.toast(t(isCopied ? 'Copied. Paste it into your report and write what happened.' : 'Could not copy.'))
              }}>{say(t('Copy report'))}</Button>
            </Box>
            {HELP.map(([title, lines]) => (
              <Box flexDirection="column">
                <Text size={size.text} weight="semibold">{t(title)}</Text>
                {(lines as readonly (readonly [string, Key])[]).filter(([keys]) => platform !== 'macos' || !keys.startsWith('Alt')).map(([keys, what]) => (
                  <Box flexDirection="row" gap="sm">
                    <Box width={14 * size.scale} flexShrink={0}>
                      <Text size={size.small} mono>{named(platform === 'macos' ? keys.replace('Ctrl', '⌘') : keys)}</Text>
                    </Box>
                    <Text size={size.small} dimColor>{t(what)}</Text>
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        )}
        {id !== '' && (
          <Box
            flexDirection="column"
            flexGrow={1}
            // A low pane has no room for both; hidden, the note keeps its undo.
            display={cardRows > 0 && rows < cardRows + 10 ? 'none' : 'flex'}
            borderStyle="round"
            borderColor={isTyping ? 'suggestion' : 'promptBorder'}
            padding={0}
            backgroundColor="userMessageBackground"
          >
            {page}
          </Box>
        )}
        {isAsking ? (
          <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap="sm">
            {say(`${t('Delete for good?')} ${doomed === 'all' ? `(${gone.length})` : ([...gone, ...list].find(n => n.id === doomed)?.title ?? '')}`)}
            <Box flexDirection="row" gap="xs">
              <Button key="no" label={t('Cancel')} onPress={() => update($, deleting, () => '')}>{say(t('Cancel'))}</Button>
              <Button key="yes" label={t('Delete')} variant="primary" onPress={() => purge($, doomed)}>{say(t('Delete'))}</Button>
            </Box>
          </Box>
        ) : (
          <Box flexDirection="row" alignItems="center" gap="sm">
            <Box flexDirection="row" flexWrap="wrap" gap="xs">
              <Button key="options" plain dimColor label={t(isOptions ? 'Hide options' : 'Options')} onPress={() => update($, card, () => (isOptions ? '' : 'options'))}>{say(t(isOptions ? 'Hide options' : 'Options'))}</Button>
              <Button key="help" plain dimColor label={t(shown === 'help' ? 'Hide help' : 'Help')} onPress={() => update($, card, is => (is === 'help' ? '' : 'help'))}>{say(t(shown === 'help' ? 'Hide help' : 'Help'))}</Button>
              <Button key="delete" plain dimColor label={t('Delete')} onPress={() => remove($, id)}>{say(t('Delete'))}</Button>
            </Box>
            {away('away-bottom', { marginTop: -0.4 })}
            <Button key="send" label={t(isPicked ? 'Send selection' : 'Send to chat')} variant="primary" onPress={() => send($)}>{say(t(isPicked ? 'Send selection' : 'Send to chat'))}</Button>
          </Box>
        )}
        {isListed && (
          <Box position="absolute" top={2} left={0} flexDirection="column" padding="xs" borderStyle="round" borderColor="promptBorder" backgroundColor="userMessageBackground">
            {list.length > 1 && (
              <Input key="search" value={await read($, query)} placeholder={t('Search notes')} submitLabel={t('open')} onInput={text => void update($, query, () => text)} onSubmit={() => void (found[0] && show($, found[0].id).then(() => unlist($)))} />
            )}
            {found.slice(0, room).map(n => (
              <Box key={`row:${n.id}`} flexDirection="row" alignItems="center" justifyContent="space-between">
                <Button key={`pick:${n.id}`} plain label={n.title} onPress={() => show($, n.id)}>
                  <Box flexDirection="row" alignItems="center" gap="sm" paddingX="sm" paddingY={0.2}>
                    <Box width={1.2 * size.scale} height={0.5 * size.scale} flexShrink={0} padding={0} borderStyle="round" borderColor={n.color === 'text' ? 'inactive' : n.color} {...(n.color !== 'text' && { backgroundColor: n.color })} />
                    <Text size={size.text} {...(n.id === id && { weight: 'semibold' as const })}>{n.title}</Text>
                  </Box>
                </Button>
                <Button key={`pin:${n.id}`} plain dimColor={!n.isPinned} label={`${t(n.isPinned ? 'Unpin' : 'Pin')}: ${n.title}`} onPress={() => label($, n.id, { isPinned: !n.isPinned })}>
                  {'Svg' in table ? <table.Svg source={n.isPinned ? PINNED : PIN} alt="" width={14 * size.scale} height={14 * size.scale} /> : say(n.isPinned ? '★' : '☆')}
                </Button>
              </Box>
            ))}
            {found.length === 0 && <Text size={size.text} dimColor>{t('Nothing found.')}</Text>}
            {more(found.length, room)}
            <Button key="trash" plain dimColor label={t('Trash')} onPress={async () => {
              await load($)
              await update($, card, () => 'trash')
            }}>
              <Box paddingX="sm" paddingY={0.2}>{say(`${t('Trash')} (${gone.length})`)}</Box>
            </Button>
          </Box>
        )}
      </Box>
    )
  })
}
