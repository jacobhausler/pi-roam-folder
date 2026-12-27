// The plugin's web facet: the folder kind's title and icon on the page, its view (the coding app's start composer at
// the folder), what "+ New" recommends, and dragging sessions and folders in the coding rail.

import { defineFacet, Pi, Translations } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { FolderIcon, Recommended, type WorkspaceViewProps, workspacePage } from "@earendil-works/pi-roam/v1/web";
import { CodingRailSections, StartComposer } from "@earendil-works/pi-roam/v1/web/coding";
import { Folder, FolderView } from "./contract.ts";
import { RailDrag } from "./drag.tsx";
import { messages } from "./messages.ts";
import { folderPlugin } from "./plugin.ts";

/** A folder's view: the start composer at the folder, as a project's view is. */
function FolderScreen({ workspace }: WorkspaceViewProps) {
	return <StartComposer place={workspace} />;
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	workspacePage(self, Folder, {
		title: messages.message("folder"),
		icon: FolderIcon,
		views: [{ id: FolderView, title: messages.message("folder"), component: FolderScreen }],
	});
	self.contribute(Recommended, [
		{ place: Pi, app: CodingApp, kinds: [Folder] },
		{ place: Folder, kinds: [SessionWorkspace] },
	]);
	self.contribute(CodingRailSections, [
		{ slot: "header", part: folderPlugin.id("drag"), order: 3, component: RailDrag },
	]);
});
