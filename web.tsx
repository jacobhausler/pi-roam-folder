// The plugin's web facet: the folder kind's title and icon on the page, and what "+ New" recommends.

import { defineFacet, Pi, Translations } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { FolderIcon, Recommended, workspacePage } from "@earendil-works/pi-roam/v1/web";
import { Folder } from "./contract.ts";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	workspacePage(self, Folder, {
		title: messages.message("folder"),
		icon: FolderIcon,
	});
	self.contribute(Recommended, [
		{ place: Pi, app: CodingApp, kinds: [Folder] },
		{ place: Folder, kinds: [SessionWorkspace] },
	]);
});
