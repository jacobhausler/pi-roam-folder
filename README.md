# Folder

A folder of chat sessions for [Pi Roam](https://pi.dev/roam)'s Coding app. A folder is a bare place in the sidebar that holds sessions and nested folders. It has no start folder, machine or model of its own: a session moved into it keeps the folder it already works in.

## Install

On your Pi's **Plugins** page choose **Add plugin** and enter `npm:pi-roam-folder`, or run:

```sh
pi-roam plugin install npm:pi-roam-folder
```

Requires Pi Roam 1.11 or later in the 1.x series, with Coding (`pi.coding`) and Sessions (`pi.sessions`).

## Use

- **Make one:** in Coding, open the ⋯ menu beside **+ New** and choose **New Folder**; or press ⌘K → **New thing…** and pick **Folder**. Name it and press **Make**.
- **Put sessions in it:** a session's row menu **Move…** moves it into a folder, or out to Global or another place. Moving a session changes where it lives in the sidebar, never where its agents work or the model it uses.
- **Nest:** a folder holds folders as well as sessions, to any depth.
- **Drag to organize:** in the desktop sidebar, drag a session or folder row onto another folder (or a project) row to move it there; drag it onto **Move to Global** (which takes Search's place while you drag) to move it out to the top level. A folder takes everything inside it. Drops use Pi's own Move rules and default options; if a move would take inherited access or resources away, a confirm asks first.
- **Open a folder, start a session:** clicking a folder opens the coding app's start composer with Where preset to the folder — the same screen a project opens. Write the first message to start a session there. With no Session defaults of its own the folder inherits Global's, so the session works in a scratch folder on This device until you pick a folder in Where. The folder row's ⋯ → **New** and ⌘K → **New session** open the same composer.
- **A folder is a place:** Share, Rename, Move, Archive and Delete are in its row's ⋯ menu; its **Settings** there lists what lives in it and the configuration it inherits from Global.

## What it is

- One workspace kind, `local.folder.folder`, declared with Pi Roam's own machinery: a non-leaf place (`leaf: false`) that an Editor of the place above may make (`make: { atLeast: editor }`), with an empty input.
- No files on disk, no store, no agent tools, no app. One view: the coding app's own start composer at the folder (`StartComposer`), so opening a folder shows the composer there, not a page of its own. The Coding rail draws a folder like any place; nested folders, move, rename, archive, share and delete, the add sheet and the **Recommended** entries are the built-ins'.
- It adds no instruction layer of its own: the built-in **Instructions** (`pi.prompt.instructions`) and **Session defaults** (`pi.sessions.defaults`) work at any place, and `AGENTS.md` files are still read from the folder each session works in. A folder carries no settings of its own: sessions in it inherit Global's providers, models and instructions exactly as sessions outside. For a project with its own start folder and instructions, use Pi's built-in Project.

## Development

With Node.js 26.15.1 or newer:

```sh
npm ci --ignore-scripts
npm run check
npm test
npm pack --dry-run
```

Tests start a real server with Pi Roam's test server; no provider credentials are needed.

[MIT license](https://github.com/jacobhausler/pi-roam-folder/blob/main/LICENSE) · [Changelog](https://github.com/jacobhausler/pi-roam-folder/blob/main/CHANGELOG.md)
