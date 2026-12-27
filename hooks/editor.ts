// The note editor's logic, no drawing: text + caret in, text + caret out.

export type Snap = { text: string; caret: number; anchor: number }
export type Editor = Snap & {
  goal: number | null // column Up / Down aim for
  top: number // first visible row
  undo: Snap[]
  redo: Snap[]
  last: string // what the last edit was: a run of typing is one undo step
  isFull: boolean
}
export type Key = { key: string; ctrl?: true; shift?: true; meta?: true }
// `line`: where its line starts; `looks`: how that line's letters are drawn (`paint`).
export type Row = { start: number; end: number; line: number; looks: string; isTitle?: true; isGap?: true }

// The first line is the note's title, drawn like a heading: their letters are `big.title` times as wide
// as the text's, and each of their rows is two high, the upper one a gap no caret
// stands in. Text as large as the title leaves it a row like any other.
// All notes on screen look alike, so the page just sets it before each use.
export const big = { title: 22 / 13 }
const wide = (r: Row) => (r.isTitle ? big.title : 1)

// ponytail: one post carries the whole note and is refused over 100,000
// serialized characters; split the note into parts if anyone needs more.
export const MAX_CHARS = 40_000

export const create = (text: string): Editor => ({
  text,
  caret: text.length,
  anchor: text.length,
  goal: null,
  top: 0,
  undo: [],
  redo: [],
  last: '',
  isFull: false,
})

export const clean = (s: string) =>
  s
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, '')

export const range = (e: Snap): [number, number] => [
  Math.min(e.caret, e.anchor),
  Math.max(e.caret, e.anchor),
]
export const selected = (e: Snap) => e.text.slice(...range(e))

// Never stop inside a surrogate pair (emoji).
const isLow = (s: string, i: number) => {
  const c = s.charCodeAt(i)
  return c >= 0xdc00 && c <= 0xdfff
}
const before = (s: string, i: number) =>
  i <= 0 ? 0 : isLow(s, i - 1) && i > 1 ? i - 2 : i - 1
const after = (s: string, i: number) =>
  i >= s.length ? s.length : isLow(s, i + 1) ? i + 2 : i + 1

const wordLeft = (s: string, i: number) => {
  while (i > 0 && /\s/.test(s[i - 1]!)) i--
  while (i > 0 && !/\s/.test(s[i - 1]!)) i--
  return i
}
const wordRight = (s: string, i: number) => {
  while (i < s.length && !/\s/.test(s[i]!)) i++
  while (i < s.length && /\s/.test(s[i]!)) i++
  return i
}

// How many letters wide a character is drawn. Chinese, Japanese and Korean ones and
// emoji come from fonts of their own; a mark stands over the letter before it.
// ponytail: as the desktop app draws them, measured; a terminal has 2 for both.
const CJK = /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}]/u
const EMOJI = /\p{Emoji_Presentation}/u
const MARK = /[\p{M}\u200b-\u200d]/u
const cells = (c: string) =>
  c < '\u0300' ? 1 : CJK.test(c) ? 1.82 : EMOJI.test(c) ? 2.5 : MARK.test(c) ? 0 : 1
const lengthOf = (s: string) => [...s].reduce((n, c) => n + cells(c), 0)

/** Where `room` letters from `from` end; a character is in once `share` of it is, a hidden one takes no room. */
const reach = (text: string, from: number, end: number, room: number, { line, looks }: Pick<Row, 'line' | 'looks'>, share = 1) => {
  let i = from
  while (i < end) {
    const c = String.fromCodePoint(text.codePointAt(i)!)
    const look = looks[i - line]
    const size = look === 'x' ? 0 : look === 'W' ? 2 : cells(c)
    if (room < size * share) break
    room -= size
    i += c.length
  }
  // A mark goes with its letter.
  while (i > from && i < end && MARK.test(text[i]!)) i++
  return i
}

/** The rows as drawn: lines, wrapped at `width` after a space, or beside a character of a language without them. The line `raw` is in shows its marks. */
export const layout = (text: string, width: number, raw = -1): Row[] => {
  const rows: Row[] = []
  let start = 0
  const full = width
  for (const line of text.split('\n')) {
    const end = start + line.length
    let from = start
    // A list that starts the note has no title over it.
    const isTitle = (start === 0 && !ITEM.test(line)) || HEAD.test(line)
    const drawn = { line: start, looks: paint(line, raw >= start && raw <= end) }
    const width = isTitle ? Math.floor(full / big.title) : full
    const add = (r: { start: number; end: number }) => {
      if (isTitle && big.title > 1) rows.push({ ...drawn, start: r.start, end: r.start, isGap: true })
      rows.push({ ...drawn, ...r, ...(isTitle && { isTitle }) })
    }
    for (;;) {
      const fits = Math.max(reach(text, from, end, width, drawn), after(text, from))
      if (fits >= end) break
      let cut = fits
      while (cut > from && text[cut - 1] !== ' ' && !CJK.test(text[cut - 1]!) && !CJK.test(text[cut]!)) cut--
      if (cut === from) cut = fits
      add({ start: from, end: cut })
      from = cut
    }
    add({ start: from, end })
    start = end + 1
  }
  return rows
}

export const rowOf = (rows: Row[], caret: number) => {
  let i = rows.length - 1
  while (i > 0 && rows[i]!.start > caret) i--
  return i
}

/** The text index at a row and a column, in cells. */
export const at = (text: string, rows: Row[], row: number, column: number) => {
  let i = Math.max(0, Math.min(rows.length - 1, row))
  if (rows[i]!.isGap) i++
  const r = rows[i]!
  // The end of a wrapped row is the start of the next one: stay on this one.
  const isWrapped = rows[i + 1]?.start === r.end
  const last = isWrapped ? before(text, r.end) : r.end
  return reach(text, r.start, last, column / wide(r), r, 0.5)
}

export const move = (e: Editor, caret: number, isSelecting = false): Editor => ({
  ...e,
  caret,
  anchor: isSelecting ? e.anchor : caret,
  goal: null,
  last: '',
})

const splice = (
  e: Editor,
  from: number,
  to: number,
  text: string,
  kind: string,
): Editor => {
  if (from === to && !text) return e
  if (e.text.length - (to - from) + text.length > MAX_CHARS && text)
    return { ...e, isFull: true }
  const isSameRun = kind !== '' && kind === e.last
  const caret = from + text.length
  return {
    ...e,
    text: e.text.slice(0, from) + text + e.text.slice(to),
    caret,
    anchor: caret,
    goal: null,
    undo: isSameRun
      ? e.undo
      : [...e.undo, { text: e.text, caret: e.caret, anchor: e.anchor }].slice(-100),
    redo: [],
    last: kind,
    isFull: false,
  }
}

export const insert = (e: Editor, text: string, kind = ''): Editor =>
  splice(e, ...range(e), clean(text), kind)

const travel = (e: Editor, from: 'undo' | 'redo'): Editor => {
  const to = from === 'undo' ? 'redo' : 'undo'
  const snap = e[from].at(-1)
  if (!snap) return e
  const now = { text: e.text, caret: e.caret, anchor: e.anchor }
  return {
    ...e,
    ...snap,
    [from]: e[from].slice(0, -1),
    [to]: [...e[to], now],
    goal: null,
    last: '',
    isFull: false,
  }
}

// "- ", "* ", "• ", "1. " or a task's "[ ] ", with or without a "- ", after any indent.
const ITEM = /^( *)(?:[-*•] \[[ xX]?\]|\[[ xX]?\]|[-*•]|(\d+)\.) /
const HEAD = /^#{1,6} /
const TASK = /^( *(?:[-*•] )?)\[([ xX]?)\](?: |$)/

export const lineStart = (s: string, i: number) => (i === 0 ? 0 : s.lastIndexOf('\n', i - 1) + 1)
export const lineEnd = (s: string, i: number) => {
  const end = s.indexOf('\n', i)
  return end < 0 ? s.length : end
}

/** Enter: the next list item; on an empty item, the end of the list. */
const newLine = (e: Editor): Editor => {
  const start = lineStart(e.text, e.caret)
  const line = e.text.slice(start, lineEnd(e.text, e.caret))
  const item = ITEM.exec(line)
  if (!item || e.caret !== e.anchor || e.caret < start + item[0].length)
    return insert(e, '\n')
  if (item[0] === line) return splice(e, start, start + line.length, '', '')
  const mark = item[2] ? `${item[1]}${Number(item[2]) + 1}. ` : item[0].replace(/\[[xX]?\]/, '[ ]')
  return insert(e, `\n${mark}`)
}

/** Ticks the task whose box is at `i`, or clears it; null where no box is. */
export const tick = (e: Editor, i: number): Editor | null => {
  const start = lineStart(e.text, i)
  const task = TASK.exec(e.text.slice(start, lineEnd(e.text, i)))
  if (!task) return null
  const box = start + task[1]!.length
  const inside = task[2]!
  if (i < box || i > box + 2 + inside.length) return null
  const done = splice(e, box + 1, box + 1 + inside.length, inside.trim() ? ' ' : 'x', '')
  // An empty `[]` grows by the letter put in.
  const moved = (n: number) => (n > box + 1 ? n + 1 - inside.length : n)
  return done.isFull ? done : { ...done, caret: moved(e.caret), anchor: moved(e.anchor) }
}

/**
 * How each letter of a line is drawn: ' ' plain, 'b' bold, 'd' a task done, 'c' a task's
 * box, 'm' the marks that make a heading or bold text. In a line nobody writes in, the
 * marks are 'x', hidden, a list's dash is 'l', a dot, and a box is 'C', a real one, three
 * letters wide: in `[]` the last is 'W', two wide.
 */
export const paint = (line: string, isRaw: boolean) => {
  if (!/[#*\-•[]/.test(line)) return ''
  const looks = [...' '.repeat(line.length)]
  const mark = isRaw ? 'm' : 'x'
  const head = HEAD.exec(line)?.[0].length ?? 0
  // Of a mark alone nothing would be left to see.
  if (head && line.slice(head).trim()) looks.fill(mark, 0, head)
  for (const bold of line.matchAll(/\*\*(?=[^\s*])(.*?[^\s*])\*\*/g)) {
    const end = bold.index + bold[0].length
    looks.fill('b', bold.index, end).fill(mark, bold.index, bold.index + 2).fill(mark, end - 2, end)
  }
  const task = TASK.exec(line)
  const indent = /^ */.exec(line)![0].length
  if (task) {
    if (task[2]!.trim()) for (const [i, l] of looks.entries()) if (l !== mark) looks[i] = 'd'
    const box = task[1]!.length
    looks.fill(mark, indent, box).fill(isRaw ? 'c' : 'C', box, box + 2 + task[2]!.length)
    if (!isRaw && !task[2]) looks[box + 1] = 'W'
  } else if (!isRaw && /^ *[-*] /.test(line)) looks[indent] = 'l'
  return looks.join('')
}

/** The selected lines one step in (text, item, sub-item) or one step back. */
const indent = (e: Editor, isBack: boolean): Editor => {
  const [a, b] = range(e)
  const from = lineStart(e.text, a)
  const to = lineEnd(e.text, b)
  const lines = e.text.slice(from, to).split('\n')
  let caret = e.caret
  let anchor = e.anchor
  let start = from // in the old text
  const next = lines.map(line => {
    const item = ITEM.exec(line)
    const spaces = /^ */.exec(line)![0].length
    let changed = line
    if (isBack)
      changed = item && spaces === 0 ? line.slice(item[0].length) : line.slice(Math.min(2, spaces))
    else if (item) changed = `  ${line}`
    else if (line || lines.length === 1) changed = `${line.slice(0, spaces)}- ${line.slice(spaces)}`
    const by = changed.length - line.length
    // Later lines move whole; within this one, never past its start.
    const shift = (old: number, now: number) =>
      old < start ? now : now + (old > start + line.length ? by : Math.max(by, start - old))
    caret = shift(e.caret, caret)
    anchor = shift(e.anchor, anchor)
    start += line.length + 1
    return changed
  })
  const done = splice(e, from, to, next.join('\n'), '')
  return done.isFull || done === e ? done : { ...done, caret, anchor }
}

// The letters of the shortcuts, where a Cyrillic keyboard has them.
const CYRILLIC: Record<string, string> = { ф: 'a', с: 'c', м: 'v', ч: 'x', я: 'z', н: 'y' }

/** The letter pressed with Ctrl or ⌘, '' for typing. */
export const shortcut = (k: Key) => {
  // Ctrl+Alt is AltGr on Windows: how Polish letters are typed.
  if (!k.ctrl === !k.meta) return ''
  const c = k.key.toLowerCase()
  const letter = CYRILLIC[c] ?? c
  // ⌘ and Option come as the same `meta`, and Option types: ą, @, but no plain letter.
  return k.ctrl || /^[a-z]$/.test(letter) ? letter : ''
}

/** A space typed; after `[]` it also goes in between: a task. */
const space = (e: Editor): Editor => {
  const typed = e.text.slice(lineStart(e.text, e.caret), e.caret)
  if (e.caret !== e.anchor || !/^ *(?:[-*•] )?\[\]$/.test(typed)) return insert(e, ' ')
  return splice(e, e.caret - 1, e.caret, ' ] ', '')
}

/** One key; copy, cut and paste reach outside, so the surface does those. */
export const press = (e: Editor, k: Key, width: number, page: number, isMac = false): Editor => {
  // On a Mac ⌘+arrow goes to the line's ends, and Option+arrow looks the same here.
  if (isMac && k.meta && (k.key === 'left' || k.key === 'right'))
    return press(e, { key: k.key === 'left' ? 'home' : 'end', ...(k.shift && { shift: true }) }, width, page)
  const { text, caret } = e
  const has = e.caret !== e.anchor
  const sel = k.shift === true
  const rows = layout(text, width, caret)
  const row = rowOf(rows, caret)
  const vertical = (by: number): Editor => {
    const goal = e.goal ?? lengthOf(text.slice(rows[row]!.start, caret)) * wide(rows[row]!)
    const to = row + by + (rows[row + by]?.isGap ? Math.sign(by) : 0)
    const next =
      to < 0 ? 0 : to >= rows.length ? text.length : at(text, rows, to, goal)
    return { ...move(e, next, sel), goal }
  }
  switch (k.key) {
    case 'return':
    case 'enter':
      return newLine(e)
    // The desktop app keeps Tab for itself; Alt+Right / Alt+Left do the same.
    case 'tab':
      return indent(e, sel)
    case 'space':
    case ' ':
      if (k.ctrl || k.meta) return e
      return space(e)
    case 'backspace':
      if (has) return insert(e, '')
      return splice(e, k.ctrl || k.meta ? wordLeft(text, caret) : before(text, caret), caret, '', 'erase')
    case 'delete':
      if (has) return insert(e, '')
      return splice(e, caret, k.ctrl || k.meta ? wordRight(text, caret) : after(text, caret), '', 'erase')
    case 'left':
      if (k.meta && !k.ctrl) return indent(e, true)
      if (has && !sel) return move(e, range(e)[0])
      return move(e, k.ctrl ? wordLeft(text, caret) : before(text, caret), sel)
    case 'right':
      if (k.meta && !k.ctrl) return indent(e, false)
      if (has && !sel) return move(e, range(e)[1])
      return move(e, k.ctrl ? wordRight(text, caret) : after(text, caret), sel)
    case 'up':
      return vertical(-1)
    case 'down':
      return vertical(1)
    case 'pageup':
      return vertical(-page)
    case 'pagedown':
      return vertical(page)
    case 'home':
      return move(e, k.ctrl ? 0 : rows[row]!.start, sel)
    case 'end':
      return move(e, k.ctrl ? text.length : at(text, rows, row, Infinity), sel)
  }
  if ([...k.key].length !== 1) return e
  const c = shortcut(k)
  if (c) {
    if (c === 'a') return { ...move(e, text.length), anchor: 0 }
    if (c === 'z') return travel(e, k.shift ? 'redo' : 'undo')
    if (c === 'y') return travel(e, 'redo')
    return e
  }
  // Undo goes back a word at a time.
  return insert(e, k.key, has ? '' : 'type')
}

/** Scrolls just enough to keep the caret's row in view. */
export const follow = (e: Editor, width: number, height: number, raw = e.caret): Editor => {
  const rows = layout(e.text, width, raw)
  const row = rowOf(rows, e.caret)
  const lowest = Math.max(0, rows.length - height)
  const first = rows[row - 1]?.isGap ? row - 1 : row
  const top = Math.min(lowest, Math.max(row - height + 1, Math.min(e.top, first)))
  return top === e.top ? e : { ...e, top }
}

/** The scrollbar's thumb in rows from the top, or null while all rows fit. */
export const thumb = (total: number, height: number, top: number) => {
  if (total <= height) return null
  const size = Math.max(Math.min(2, height), (height * height) / total)
  return { size, start: (Math.min(1, top / (total - height)) * (height - size)) }
}

/** The first visible row once the thumb was dragged to start at `start`. */
export const scrolled = (total: number, height: number, start: number) => {
  const free = height - (thumb(total, height, 0)?.size ?? height)
  if (free <= 0) return 0
  return Math.round(Math.max(0, Math.min(1, start / free)) * (total - height))
}
