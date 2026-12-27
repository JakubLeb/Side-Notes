import type { ClientModule } from 'claude-code'

import type { Look } from '../types'
import { at, big, create, follow, insert, layout, move, press, range, scrolled, selected, shortcut, thumb, tick } from './editor'
import type { Editor, Row } from './editor'

// `hasPane`: the pane has the keyboard, the note itself only with `isFocused`.
type Props = { text: string; isFocused: boolean; hasPane: boolean; look: Look; hint: string; isMac: boolean; paste?: { n: number; text: string }; pulled?: { n: number; from: string } }
// The box is changed in place: two keys in one frame both count.
// `synced`: the text when the keyboard last left, to tell our edits from others'.
// `seen`: the text of the last drawing.
// `asked`, `pasted`: how many pastes were asked for and came.
// `isIn`: the note had the keyboard at the last drawing.
// `isFree`: scrolled away from the caret, until the next key or click in the text.
// `grab`: what the held mouse button does: selects, or drags the scrollbar, held
// this many rows below its top; a click that ticked a task does no more.
// `raw`: where the line is that shows its marks: the caret's, -1 without the keyboard.
// It waits for the mouse button, or the text would move away under a click.
// `cell`, `high`: a letter's width and a row's height, in the app's cells.
type Box = { cell: number; high: number; ed: Editor; synced: string; seen: string; asked: number; pasted: number; pulled: number; isMac: boolean; isIn: boolean; isFree: boolean; raw: number; grab?: 'text' | 'tick' | number; point: () => () => void; unpoint?: () => void }
type Local = { box: Box }

// The margins around the text, in cells: a click in them is a click in the note.
const LEFT = 2
const TOP = 0.75

// Beside the app's 13 px code font on 16 px rows: how wide a letter and how high
// a row is.
// ponytail: the desktop app's sizes in px; clicks land a letter off once the app
// changes them.
const TITLE = 22 / 13
const SIZES = {
  small: { size: 'caption', cell: 12 / 13, row: 0.95 },
  normal: { size: undefined, cell: 1, row: 1 },
  large: { size: 'heading', cell: 15 / 13, row: 1.25 },
  huge: { size: 'title', cell: TITLE, row: 1.75 },
} as const

// By the letters `paint` answers in.
const LOOKS: Record<string, { weight?: 'semibold'; dimColor?: true; color?: string } | undefined> = {
  b: { weight: 'semibold' },
  m: { dimColor: true },
  d: { dimColor: true },
  c: { color: 'suggestion' },
}

// The app's cell in px.
const PX = { x: 7.15, y: 16 }
// Where the middle of the tick's ink is, right of and below its text's corner, in
// the letter's size: the app centres the letter, not what is drawn of it.
const TICK = { x: 0.375, y: 0.61 }

// While the title is typed the list of notes keeps the old one: posts say
// `left` once the caret is below it or the keyboard is gone.
// Every post of the text says what is selected: a later one in the same frame
// replaces it.
const told = (ed: Editor) => ({ text: ed.text, left: isBelowTitle(ed), pick: range(ed) })
const isSelecting = (ed: Editor) => ed.caret !== ed.anchor

const isBelowTitle = (ed: Editor) => ed.text.slice(0, ed.caret).trimStart().includes('\n')

const Page: ClientModule<Props, Local> = (props, surface) => {
  const { Box, Text } = surface.elements
  // The editor counts in letters and rows of the text, the app in cells.
  const face = SIZES[props.look.size] ?? SIZES.normal
  const { cell } = face
  const high = face.row * (props.look.isLoose ? 1.35 : 1)
  big.title = TITLE / cell
  const columns = () => surface.columns || 40
  // Right of the text: the caret at a row's end and the scrollbar.
  const width = () => Math.max(8, Math.floor((columns() - LEFT - 3) / box!.cell))
  const height = () => Math.max(1, Math.floor(((surface.rows || 14) - 2 * TOP) / box!.high))

  let box = surface.state?.box
  if (!box) {
    const mine: Box = { cell, high, ed: create(props.text), synced: props.text, seen: props.text, asked: 0, pasted: 0, pulled: props.pulled?.n ?? 0, isMac: props.isMac, isIn: false, isFree: false, raw: -1, point: () => () => {} }
    box = mine
    const show = (ed: Editor, extra?: { copy?: string | [number, number]; paste?: number; isFull?: true }) => {
      if (ed.isFull && !mine.ed.isFull) extra = { ...extra, isFull: true }
      const isChanged =
        ed.text !== mine.ed.text ||
        (isBelowTitle(ed) && !isBelowTitle(mine.ed)) ||
        ((isSelecting(ed) || isSelecting(mine.ed)) && String(range(ed)) !== String(range(mine.ed)))
      // Copying leaves the view where it was scrolled to.
      if (ed !== mine.ed) mine.isFree = false
      mine.ed = mine.isFree ? ed : follow(ed, width(), height())
      surface.setState({ box: mine })
      // A key that got here says the note has the keyboard after all (Tab).
      if (isChanged || extra) surface.post({ ...told(mine.ed), back: !mine.isIn, ...extra })
    }
    surface.onKey(k => {
      mine.grab = undefined
      const ed = mine.ed
      const c = shortcut(k)
      if (c === 'v') return show(ed, { paste: ++mine.asked })
      if (c === 'c' || c === 'x') {
        const copy = selected(ed)
        // Copied: where it is in the text posted, which twice may be too long for a post.
        if (copy) show(c === 'x' ? insert(ed, '') : ed, { copy: c === 'x' ? copy : range(ed) })
        return
      }
      show(press(ed, k, width(), height(), mine.isMac))
    })
    mine.point = () => surface.onPointer(p => {
      if (p.button !== 'left' || (p.type !== 'down' && p.type !== 'move')) {
        if (p.type === 'up') {
          mine.grab = undefined
          surface.setState({ box: mine })
        }
        return
      }
      const ed = mine.ed
      const rows = layout(ed.text, width(), mine.raw)
      if (p.type === 'down' && !mine.isIn) surface.post({ back: true })
      const y = ((p.fine?.y ?? p.y + 0.5) - TOP) / mine.high
      // The press that brought the keyboard was the app's, its drag is ours.
      const isStart = p.type === 'down' || mine.grab === undefined
      if (isStart) {
        const bar = p.x >= columns() - 3 ? thumb(rows.length, height(), ed.top) : null
        const isOnThumb = bar && y >= bar.start && y <= bar.start + bar.size
        mine.grab = bar ? (isOnThumb ? y - bar.start : bar.size / 2) : 'text'
      }
      if (typeof mine.grab === 'number') {
        const top = scrolled(rows.length, height(), y - mine.grab)
        mine.ed = { ...ed, top }
        mine.isFree = true
        return surface.setState({ box: mine })
      }
      if (mine.grab === 'tick') return
      const caret = at(ed.text, rows, ed.top + Math.floor(y), ((p.fine?.x ?? p.x) - LEFT) / mine.cell)
      const ticked = p.type === 'down' && !p.shift ? tick(ed, caret) : null
      if (ticked) {
        mine.grab = 'tick'
        // The view stays where it is, wherever the caret was left.
        mine.isFree = true
        mine.ed = ticked
        surface.setState({ box: mine })
        return surface.post({ ...told(ticked), back: !mine.isIn })
      }
      show(move(ed, caret, !isStart || p.shift === true))
    })
    surface.setState({ box: mine })
    // Nothing is selected in a note just drawn.
    surface.post({ pick: [0, 0] })
  }
  box.cell = cell
  box.high = high

  // The desktop app drops an Enter pressed within 0.5 s of another key in a pane
  // it did not see clicked, and a click this module listens for never reaches
  // it. So the click that brings the keyboard is the app's; later ones are ours.
  if (props.hasPane) box.unpoint ??= box.point()
  else {
    box.unpoint?.()
    box.unpoint = undefined
  }

  // Another chat may have changed the note since the keyboard left, and a pane
  // the app puts back starts from an old drawing: go on from the saved text.
  // Without the keyboard only a text that is new here counts: the drawing made as
  // the keyboard left may be older than the last save.
  // From another computer: taken even under the keyboard, unless something was
  // typed since.
  const { pulled } = props
  if (pulled && pulled.n > box.pulled) {
    box.pulled = pulled.n
    if (box.ed.text === pulled.from && props.text !== pulled.from) {
      const caret = Math.min(box.ed.caret, props.text.length)
      box.ed = { ...create(props.text), caret, anchor: caret, top: box.ed.top }
      box.synced = props.text
    }
  }
  const isNews = props.isFocused || props.text !== box.seen
  box.seen = props.text
  if (!box.isIn && isNews && box.ed.text === box.synced && props.text !== box.synced) {
    const wasSelecting = isSelecting(box.ed)
    box.ed = create(props.text)
    box.synced = props.text
    if (wasSelecting) surface.post(told(box.ed))
    box.isFree = false
  }
  if (!props.isFocused && box.isIn && box.ed.text !== box.synced) {
    box.synced = box.ed.text
    surface.post({ ...told(box.ed), left: true })
  }
  box.isIn = props.isFocused

  const { paste } = props
  if (paste && paste.n > box.pasted) {
    box.pasted = paste.n
    if (paste.text) {
      box.isFree = false
      box.ed = follow(insert(box.ed, paste.text), width(), height())
      surface.setState({ box })
      surface.post(told(box.ed))
    }
  }

  // Kept: a click is read by the rows drawn.
  if (box.grab === undefined) box.raw = props.isFocused ? box.ed.caret : -1
  if (!box.isFree) box.ed = follow(box.ed, width(), height(), box.raw)
  const { ed } = box
  if (!ed.text)
    return (
      <Box width="100%" height={1}>
        <Box position="absolute" left={LEFT} top={TOP + 0.25}>
          <Text size="title" weight="semibold">
            {props.isFocused && <Text inverse> </Text>}
            <Text dimColor>{props.hint}</Text>
          </Text>
        </Box>
      </Box>
    )

  const rows = layout(ed.text, width(), box.raw)
  const [from, to] = range(ed)
  const caretRow = rows.findLastIndex(r => r.start <= ed.caret)
  const top = Math.min(ed.top, Math.max(0, rows.length - height()))
  const bar = thumb(rows.length, height(), top)
  // A title alone: the hint moves under it.
  const isBare = from === to && /^.*\S.*\n$/.test(ed.text)
  const line = (r: Row, i: number) => {
    if (isBare && r.start === ed.text.length)
      return [props.isFocused && top + i === caretRow && <Text inverse> </Text>, <Text dimColor>{props.hint}</Text>]
    const lookOf = (n: number) => r.looks[n - r.line] ?? ' '
    const hasCaret = props.isFocused && from === to && top + i === caretRow
    // What is drawn inverse: the selection, or the character the caret is on.
    const [a, b] = hasCaret ? [ed.caret, ed.caret + String.fromCodePoint(ed.text.codePointAt(ed.caret) ?? 32).length] : [from, to]
    const isIn = (n: number) => n >= a && n < b
    const parts = []
    for (let n = r.start, end = n; n < r.end; n = end) {
      while (end < r.end && lookOf(end) === lookOf(n) && isIn(end) === isIn(n)) end++
      if (lookOf(n) === 'x') continue
      const look = LOOKS[lookOf(n)]
      const piece = lookOf(n) === 'l' ? '•' : lookOf(n) === 'C' ? ' '.repeat(end - n) : lookOf(n) === 'W' ? '  ' : ed.text.slice(n, end)
      parts.push(look || isIn(n) ? (
        <Text {...look} {...(isIn(n) && { inverse: true })}>{piece}</Text>
      ) : piece)
    }
    // Past the last letter: the caret there, or the line's end selected.
    if (isIn(r.end) && (hasCaret || ed.text[r.end] === '\n')) parts.push(<Text inverse> </Text>)
    return parts.length > 0 ? parts : ' '
  }
  // A task's box, over the room its `[ ]` leaves.
  const checkbox = (r: Row) => {
    const at = r.looks.indexOf('C')
    if (at < 0 || r.start !== r.line) return null
    const isDone = /[xX]/.test(ed.text[r.line + at + 1]!)
    const before = [...r.looks.slice(0, at)].filter(l => l !== 'x').length
    const px = cell > 1.5 ? 22 : cell > 1 ? 15 : 12
    const wide = 2 * cell
    const tall = (wide * PX.x) / PX.y
    const place = { position: 'absolute', left: (before + 0.2) * cell, top: (face.row - tall) / 2, width: wide, height: tall, padding: 0 } as const
    return [
      <Box {...place} borderStyle="round" borderColor={isDone ? 'suggestion' : 'inactive'} {...(isDone && { backgroundColor: 'suggestion' })} />,
      isDone && (
        <Box {...place}>
          <Box position="absolute" left={wide / 2 - (TICK.x * px) / PX.x} top={tall / 2 - (TICK.y * px) / PX.y}>
            <Text size={px === 12 ? 'caption' : px === 15 ? 'heading' : 'title'} weight="semibold" color="inverseText">✓</Text>
          </Box>
        </Box>
      ),
    ]
  }
  const seen = rows.slice(top, top + height())
  // One row high, all it holds hanging out: a drawing as tall as the region would
  // keep the region from getting lower with the pane.
  return (
    <Box width="100%" height={1}>
      <Box position="absolute" left={LEFT} top={TOP} flexDirection="column">
        {seen.map((r, i) => {
          if (r.isGap && seen[i + 1]) return null
          const hasGap = r.isTitle && rows[top + i - 1]?.isGap
          // A title cut by the edge leaves its half empty.
          const isCut = r.isGap || (hasGap && i === 0)
          return (
            <Box height={hasGap && !isCut ? 2 * high : high} flexShrink={0}>
              {r.isTitle && !isCut ? (
                <Text size="title" weight="semibold" color={props.look.color}>{line(r, i)}</Text>
              ) : (
                <Text size={face.size}>{isCut ? ' ' : line(r, i)}</Text>
              )}
              {checkbox(r)}
              {r.isTitle && !isCut && r.line === 0 && rows[top + i + 1] && rows[top + i + 1]!.line > 0 && (
                <Box position="absolute" left={0} bottom={0} width={width() * cell} height={0.06} backgroundColor="promptBorder" />
              )}
            </Box>
          )
        })}
      </Box>
      {bar && (
        <Box position="absolute" right={0.8} top={TOP + bar.start * high} width={0.6} height={bar.size * high} backgroundColor="inactive" />
      )}
    </Box>
  )
}

export default Page
