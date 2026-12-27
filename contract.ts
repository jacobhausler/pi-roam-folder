// The folder workspace kind (`local.folder.folder`): a bare place in the Coding sidebar that holds sessions and
// places below it. It has no start folder, machine or model of its own; an Editor may make one anywhere but in a leaf.

import { editor, obj } from "@earendil-works/pi-roam/v1";
import { folderPlugin } from "./plugin.ts";

export { messages } from "./messages.ts";

/** A folder: a place holding sessions and nested folders, with no folder, machine or model of its own. */
export const Folder = folderPlugin.workspace("folder", {
	leaf: false,
	make: { atLeast: editor },
	input: obj({}),
});

/** The folder's own view (`local.folder.folder`): the start composer at the folder. */
export const FolderView = folderPlugin.view("folder");
