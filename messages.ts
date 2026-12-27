// The plugin's texts people read.

import { folderPlugin } from "./plugin.ts";

export const messages = folderPlugin.messages({
	en: {
		folder: "Folder",
		moveTo: (name: string) => `Move to ${name}`,
		moveConfirmTitle: (name: string, destination: string) => `Move “${name}” to “${destination}”?`,
		moveConfirmText: "This will remove inherited access or resources. Cancel and use ⋯ → Move for details.",
		moveConfirmAct: "Move anyway",
		moveFailed: "This can't be moved there.",
	},
});
