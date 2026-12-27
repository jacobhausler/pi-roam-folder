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
- **Nest:** a folder holds folders as well as sessions, to any depth. It also holds documents and the other things any place holds.
- **Start a session there:** open the folder and choose **New here** → **Session**, or press ⌘K → **New session** with the folder shown. With no Session defaults of its own the folder inherits Global's, so the session works in a scratch folder on This device until you pick a folder in Where.
- **A folder is a place:** Share, Rename, Move, Archive and Delete are in its row's ⋯ menu; its Settings lists what lives in it.
- **A project layer, if you want one:** in a folder's Settings choose **New here** → **Instructions** and write its text. Every session at or below the folder gets it in the prompt, after the instructions of the places above. **Session defaults** at the folder give sessions started there a start folder, machine and model. Together they make the folder a lightweight project. The built-in project still needs a full folder path and a machine when it is made.
- **Clicking a folder** opens its Settings face: a folder has no view of its own. **New here** there starts a session, or adds Instructions and Session defaults.

## What it is

- One workspace kind, `local.folder.folder`, declared with Pi Roam's own machinery: a non-leaf place (`leaf: false`) that an Editor of the place above may make (`make: { atLeast: editor }`), with an empty input.
- No files on disk, no store, no agent tools, no app, no view. The Coding rail draws a folder like any place; nested folders, move, rename, archive, share and delete, the add sheet and the **Recommended** entries are the built-ins'.
- It adds no instruction layer of its own: the built-in **Instructions** (`pi.prompt.instructions`) and **Session defaults** (`pi.sessions.defaults`) work at any place, and `AGENTS.md` files are still read from the folder each session works in.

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
