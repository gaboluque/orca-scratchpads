# Scratchpads

**Throwaway notes, scripts and snippets for Orca, one tap away in the sidebar.**

Every scratchpad is a plain file in one folder. No database, no sync, no lock-in: your shell, your editor and your agents can all read them, and when you are done you delete the file.

## Features

- **Sidebar-first.** A single-column, mobile-style UI built for Orca's narrow right sidebar: a list screen and an editor screen with a back icon.
- **Plain files.** Everything lives in `~/Scratchpads` (configurable). Nothing is hidden in app storage.
- **Any file type.** `.md` by default, plus `.sh`, `.py`, `.rb`, `.ts`, `.sql`, `.json`, `.txt`, or type your own extension.
- **Syntax coloring.** Built-in highlighter for Markdown, Ruby, Python, shell, TypeScript, SQL and JSON. No network, no dependencies.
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

## Good to know

- Flat folder only: no subfolders, no hidden (dot) files, no path separators in names.
- Files over 2 MB are not opened.
- Highlighting is a lightweight regex tokenizer, not a parser: multi-line strings and heredocs may color imperfectly. Text inside Markdown code fences is not colored.
- Deleting removes the file from disk (it does not go to the Trash).

## How it works

```
orca-plugin.json   manifest and the folder setting
panel/index.html   the UI (vanilla HTML/JS, no build step) and the highlighter
src/worker.ts      Orca worker: answers the panel's "api" request
src/api.ts         the routes the panel calls
src/store.ts       file operations: name checks, list, read, save, rename, delete
```

The panel's `fetch("/api/…")` calls are shimmed to `orca.plugin.request("api", …)`. All path handling goes through `cleanName`, so a request can never leave the scratchpads folder.

## Develop

```sh
npm install
npx tsc -p .                  # type check
node --test src/store.test.ts # unit tests (no Orca needed)
orca plugin test .            # everything, including the worker test
orca plugin validate .
```

Orca reloads a dev-loaded plugin when its files change.

## License

MIT
