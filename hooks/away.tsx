import type { ClientModule } from 'claude-code'

type Spot = { unpoint?: () => void; point: () => () => void }

// An empty spot between the buttons: a click here ends the typing in the note.
// Not a Button, which the desktop app never draws without a label or a hover.
const Away: ClientModule<{ hasPane: boolean }, Spot> = (props, surface) => {
  const { Box } = surface.elements
  let spot = surface.state
  if (!spot) {
    spot = {
      // The press that brings the keyboard to the pane is the app's (page.tsx
      // says why), its release is ours.
      point: () =>
        surface.onPointer(p => {
          if (p.button === 'left' && p.type !== 'move') surface.post({ away: true })
        }),
    }
    // Only what listens for keys takes them from the note.
    surface.onKey(() => {})
    surface.setState(spot)
  }
  if (props.hasPane) spot.unpoint ??= spot.point()
  else {
    spot.unpoint?.()
    spot.unpoint = undefined
  }
  return <Box width="100%" height={1} />
}

export default Away
