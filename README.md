# Side Notes

A notepad beside the chat in the Claude desktop app. Write down a thought while Claude works, keep it for later, and send it to the chat when you are ready. Nothing in a note reaches Claude until you press **Send to chat**.

Type `/side-notes` to open it. A conversation that had the pane open gets it back when you return to it.

## Install

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace**, type `JakubLeb/Side-Notes`, then **Add plugin**.

In Claude Code in a terminal:

```
/plugin install side-notes --marketplace JakubLeb/Side-Notes
```

Then open a new conversation in the desktop app and type `/side-notes`.

## What it is good for

1. **Plan the next message while Claude is busy.** Open `/side-notes`, write the follow-up as you think of it, press **Send to chat**. If Claude is still working, the message waits its turn.
2. **Keep a to-do list for one project.** Start a line with `[ ] ` and Enter continues the list; click a box when the task is done. Switch the note to **Project** and it appears in every conversation in that folder, or to **Only here** for this conversation alone.
3. **Keep text you use often.** Leave a note on **Global** and it is there in every conversation: a review checklist, a command, a prompt you like.
4. **Collect parts of Claude's answers.** Select text in the chat, right-click it and choose **Add to notes**. It goes to the end of the note you have open.

## Writing

The first line is the title. Everything is saved as you type.

| Text | What it becomes |
| --- | --- |
| `- ` or `1. ` at the start of a line | A list |
| `[] ` or `- [ ] ` at the start of a line | A task; a click on the box ticks it, another clears it |
| `## ` at the start of a line | A heading |
| `**text**` | Bold text |

The signs themselves show only in the line you are writing in. Everywhere else you see the result.

| Keys | What they do |
| --- | --- |
| Enter | New line; in a list, the next item; on an empty item, the end of the list |
| Alt+→ / Alt+← (not on a Mac) | Make an item or a sub-item / go back one level |
| Ctrl+Z, Ctrl+Y (⌘Z, ⇧⌘Z on a Mac) | Undo, redo |
| Ctrl+C, X, V, A (⌘ on a Mac) | Copy, cut, paste, select all |
| ⌘← / ⌘→ (on a Mac) | Go to the start or the end of the line |
| Page Up, Page Down, dragging the scrollbar | Scroll |
| Esc | Stop typing |

If you were typing in the chat, the first click in the note only moves the keyboard there; the next one ticks a box.

**Send to chat** sends the whole note. While something in the note is selected, the button says **Send selection** and sends only that.

**Options** holds the size of the whole pane, line spacing, the color of the title, the color of the open note on the list, the language, the simple text field and syncing.

## The list and the trash

The button with the note's title opens the list. You can search all the notes in it, and the pin beside a note keeps it on top.

A deleted note goes to the trash, at the end of the list, for 30 days. **Restore** brings it back. A note from another project or conversation becomes **Global** when you restore it here. After 30 days, or when you empty the trash, the text is gone for good.

## Notes on more than one computer

Turn on **Sync** in Options on each computer and pick a folder your own cloud app keeps, such as OneDrive or Dropbox, or type the path of another folder. It is off until you do that.

- Every **Global** note is then also a text file in `Side Notes` in that folder, and your cloud app does the rest. While the pane is open it looks for changes every 10 seconds. **Project** and **Only here** notes, pins and colors stay on the computer.
- If you change a note on two computers before they have synced, both versions are kept, the other one as a note of its own.
- A note deleted on one computer goes to the trash on the others too. A file that is missing deletes nothing: the note writes it again. To delete a note, use **Delete** in the pane.
- A note you switch from **Global** to **Project** or **Only here** is no longer synced, but the file already in the folder stays, and so does the note on your other computers.
- When you turn syncing off, the files stay in the folder. You can delete them yourself.

## Languages

English, Deutsch, Español, Français, Italiano, Polski, Português and Українська are built in. The pane starts in the language of your system and you can change it in Options.

For any other language Claude can translate the pane's buttons and labels: the pane offers it when your system uses that language, or type its name under Options > Language. This happens once, only when you ask for it, and is then kept on your computer. The name you type is looked up in your system's list of languages, and Claude gets the name from that list, never the text you typed.

## Privacy

The author of the plugin receives nothing: no notes, no usage data, no error reports, unless you write an issue on GitHub yourself. Your notes stay until you delete them, and for 30 days more in the trash. This is everything the plugin runs, sends and stores:

- **Stored on your computer**, in the plugin's own storage in your Claude folder: your notes, your options, the translations you asked for, for each **Only here** note the ID of its conversation, and for each **Project** note the path of the project's folder. Deleted notes stay there until they leave the trash. Whether the pane was open is kept with the conversation. The plugin has no server and makes no network requests of its own.
- **Sync**, if you turn it on, writes your Global notes, those in the trash too, as plain text files into the `Side Notes` folder you chose, and reads and removes note files only there. Your cloud app uploads them under its own terms, and anyone with access to that folder can read them. The only files it writes are `<number>.md`, the note, and `<number>.tmp`, the same text for the moment of saving; it writes no settings, start-up or instruction files. To offer you a folder, the plugin reads the names of the folders in your home folder when you open this option and keeps those called OneDrive, Dropbox, Google Drive or iCloudDrive, also with a name after it, such as `OneDrive - Company`. It reads the environment variables `USERPROFILE` or `HOME` only to find that folder, and no passwords, keys or tokens.
- **Send to chat** submits a prompt as your message. It holds the text of the open note, or the selected part of it, and nothing else: nothing from the conversation, your files or your computer is added. It happens only when you press the button.
- **Paste** (Ctrl+V or ⌘V in a note) starts a small program that reads the clipboard, because a pane cannot read it by itself. The clipboard is read only when you paste, and its text goes into the note and nowhere else. These are all the programs the plugin ever starts, with commands that never change:

  | System | Command |
  | --- | --- |
  | Windows | `cat.exe /dev/clipboard` from Git for Windows; if that is missing or finds no text, Windows PowerShell with `Get-Clipboard -Raw` (the only one in WSL) |
  | macOS | `pbpaste` |
  | Linux | `wl-paste --no-newline --type text`; if that finds no text, `xclip -selection clipboard -o` |

- **Translate** sends the pane's button and label texts, and the name of the language, to a small Claude model (Haiku), which counts toward your usage. Your notes are not part of it. Unless you ask for a translation, the plugin never calls a model.
- **Report a problem** is a link to GitHub that opens in your browser. The text already in it is described under [If something goes wrong](#if-something-goes-wrong), and it reaches GitHub in that link when you open it. **Copy report** only puts the same text on your clipboard.
- **The right-click menu:** when you right-click selected text or code in the chat, the app gives that text to the plugin, so it can offer **Add to notes**. The plugin keeps it only if you choose that.
- **Conversations:** apart from that, the plugin does not read your messages, your project's files or Claude's replies. It notices when Claude is stopped, when it starts or finishes working, and when you switch or clear a conversation. The app can lose track of an open pane at those moments, so the plugin asks for its own pane again, for a few seconds after a stop. It never reopens a pane you closed.

## If something goes wrong

- **Letters with accents come out wrong, or you write in Chinese, Japanese or Korean:** turn on **Simple text field** in Options. It uses the app's own text field, without the large title, headings, bold text, clickable boxes, sending a selection, and lists that continue by themselves. On Windows, Enter there adds a line at the end of the note and Shift+Enter adds one where the caret is. On a Chinese, Japanese or Korean system this field is on from the start.
- **"Could not read the clipboard" on Linux:** install `wl-clipboard` (Wayland) or `xclip` (X11).
- **Pasting does nothing in a cloud or remote session:** the plugin runs on that machine and cannot see the clipboard of your computer.
- **A note is missing:** a note set to **Only here** appears only in the conversation where you chose that, one set to **Project** only in that project's folder. Look in the trash too. `/clear` starts a new conversation, so the note stays with the old one.
- **"Could not save":** all notes together can take up to 4 MB. Delete some old ones and empty the trash; what you just wrote is saved as soon as there is room, if you keep the conversation open. One note holds up to 40,000 characters.
- **"Could not sync":** the folder is not there right now, for example because the cloud app is not running. Your notes stay, and syncing goes on once the folder is back.
- **Something else is wrong:** press **Report a problem** in Help. It opens a new issue on GitHub in your browser with a short text already in it, and nothing is published until you submit it there. You need a GitHub account, and issues are public. Without the browser, use **Copy report**, or type `/side-notes report` if the pane stays empty. The text has the plugin's version, your system, your options, how many notes there are and the last error. It has nothing from your notes.
- **The pane disappeared:** type `/side-notes` again. The notes are still there.

## Development

Built as a Claude Code hooks module, with no dependencies. After changing `VERSION` in `hooks/register.tsx`, change it in `.claude-plugin/plugin.json` too.

```
claude plugin validate . --profile directory
claude plugin test .
```

## License

[MIT](LICENSE)
