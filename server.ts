// The plugin on the server: its one workspace kind, with no hooks, store or data of its own.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { workspaceServer } from "@earendil-works/pi-roam/v1/server";
import { Folder } from "./contract.ts";

export default defineFacet((host) => {
	workspaceServer(host, Folder, {});
});
