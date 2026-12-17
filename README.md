# Orca Scratchpads: a scratchpad plugin for Orca

**Orca Scratchpads is a plugin for the Orca app that adds a scratchpad to the sidebar: quick, disposable notes, scripts and code snippets, stored as plain Markdown and code files.**

Use it as a scratch notepad while you work: jot a note, paste a shell or Ruby script, draft a SQL query, keep a snippet for an agent, then delete it when you are done. Every scratchpad is a plain file in one folder. No database, no sync, no lock-in: your shell, your editor and your coding agents can all read the files.

## Features


- **Sidebar-first.** A single-column, mobile-style UI built for Orca's narrow right sidebar: a list screen and an editor screen with a back icon.
- **Plain files.** Everything lives in `~/Scratchpads` (configurable). Nothing is hidden in app storage.
- **Any file type.** `.md` by default, plus `.sh`, `.py`, `.rb`, `.ts`, `.sql`, `.json`, `.txt`, or type your own extension.
- **A real code editor.** Powered by [CodeMirror 6](https://codemirror.net): syntax coloring for Markdown, Ruby, Python, shell, TypeScript, SQL and JSON, language-aware auto-indent and dedent (`end`, `}` and `fi` snap back), bracket auto-close, Markdown list continuation, undo/redo and Cmd/Ctrl+F search. Bundled into the plugin, so no network is needed.
- **Markdown preview.** A Preview button on `.md` files toggles a rendered view (sanitized, so scripts in a note never run).
- **Autosave.** Saves a moment after you stop typing, and on `Cmd/Ctrl+S`. It refuses to overwrite a file that changed outside the panel.
- **Search** across file names and contents, newest first, with a text preview.
- **Quick actions.** Rename from the header, **Copy path** to hand a script or note to a shell or agent, and a red trash icon (on row hover, or in the editor) that asks "Delete?" before it deletes.

## Requirements

- Orca `>= 1.4.259`

## Install

```sh
git clone https://github.com/gaboluque/orca-scratchpads.git
cd orca-scratchpads
orca plugin dev load .                          # prints a fingerprint
orca plugin dev load . --approve <fingerprint>
orca plugin open local.scratchpads              # or the Scratchpads icon in the right sidebar
```

Approving grants the plugin its own worker process and access to its own settings. It makes no network calls and reads and writes only inside the scratchpads folder.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Scratchpads folder | `~/Scratchpads` | Where the files live. A leading `~` is expanded. Created on first use. |

## FAQ

**What is Orca Scratchpads?**
A plugin that adds a scratchpad panel to the Orca right sidebar, for temporary notes, scripts and snippets.

**Where are my scratchpads saved?**
As regular files in `~/Scratchpads`, or in the folder you set in the plugin settings.

**Which file types does it support?**
Markdown (default), shell, Python, Ruby, TypeScript, SQL, JSON and plain text, with syntax coloring. Any other extension works as plain text.

**Does it sync or upload anything?**
No. It makes no network calls and only touches the scratchpads folder.

**How do I install the Orca scratchpad plugin?**
See [Install](#install).

## Good to know

- Flat folder only: no subfolders, no hidden (dot) files, no path separators in names.
- Files over 2 MB are not opened.
- Deleting removes the file from disk (it does not go to the Trash).

## How it works

```
orca-plugin.json   manifest and the folder setting
panel/index.html   the UI (vanilla HTML/JS)
panel/editor.js    built CodeMirror bundle (generated, committed so a clone just works)
editor/editor.js   CodeMirror setup: languages, theme, keymaps
src/worker.ts      Orca worker: answers the panel's "api" request
src/api.ts         the routes the panel calls
src/store.ts       file operations: name checks, list, read, save, rename, delete
```

The editor bundle is rebuilt with `npm run build` (esbuild); you only need that if you change `editor/editor.js`. The panel's `fetch("/api/…")` calls are shimmed to `orca.plugin.request("api", …)`. All path handling goes through `cleanName`, so a request can never leave the scratchpads folder.

## Develop

```sh
npm install
npm run build               # rebuild panel/editor.js after editing editor/editor.js
npx tsc -p .                  # type check
node --test src/store.test.ts # unit tests (no Orca needed)
orca plugin test .            # everything, including the worker test
orca plugin validate .
```

Orca reloads a dev-loaded plugin when its files change.

## License

MIT
