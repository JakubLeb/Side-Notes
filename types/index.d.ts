// `lang`: the one picked, else the system's. `isPlain`: the app's own text field in
// place of the editor, unless picked only where the system's language needs it.
// `folder`: where the global notes are kept as files too.
export type Look = { size: 'small' | 'normal' | 'large' | 'huge'; isLoose: boolean; color: string; lang?: string; isPlain?: boolean; folder?: string }
// `here`: one conversation, `project`: all of one folder.
export type Scope = 'everywhere' | 'project' | 'here'
export type NoteRow = { id: string; title: string; scope: Scope; isPinned: boolean; color: string }

declare module 'claude-code' {
  interface PluginState {
    'side-notes': {
      notes: Shaped<NoteRow[]>
      open: Shaped<string>
      trash: Shaped<{ id: string; title: string }[]>
      query: Shaped<string>
      deleting: Shaped<string>
      plain: Shaped<boolean>
      card: Shaped<'' | 'list' | 'trash' | 'help' | 'options' | 'language' | 'sync'>
      made: Shaped<Record<string, string>>
      look: Shaped<Look>
      opened: boolean
    }
  }
}
