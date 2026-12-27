// The folder workspace kind on a real server (`testServer`): a folder is a place below Pi that holds a folder and a
// session; no folder is made inside a session (a leaf), and only an Editor of a folder makes one there.
import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { after, before, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until, Workspace, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids, person, refused, type TestServer, testServer, within } from "@earendil-works/pi-roam/v1/testing";
import { Folder } from "../contract.ts";

// CI runs the integration test against the unpacked npm artifact.
const src = process.env.TEST_PLUGIN_DIR ?? fileURLToPath(new URL("../", import.meta.url));
const BY = { kind: "plugin", plugin: ids.plugin("local.folder") } as const;

let t: TestServer;
let pi: WorkspaceId;
let root: string;

before(async () => {
	// The server's plugin folders are kept apart from this repository's node_modules, which holds Pi Roam's own plugins.
	root = await mkdtemp(join(tmpdir(), "folder-test-"));
	await cp(src, root, {
		recursive: true,
		filter: (path) => !["node_modules", ".git", "test"].includes(basename(path)),
	});
	t = await testServer({ plugins: [root] }, context);
	pi = await t.host.root(async (ctx) => (await ctx.get(Things, {})).pi({}, ctx), context);
});

after(async () => {
	try {
		await t?.close(context);
	} finally {
		if (root !== undefined) await rm(root, { recursive: true, force: true });
	}
});

/** A folder named `name` below `parent`, made as server code. */
function folderIn(parent: WorkspaceId, name: string): Promise<WorkspaceId> {
	return t.host.root(async (ctx) => {
		const things = await ctx.get(Things, {});
		return (await makeWorkspace(things, Folder, { workspace: parent, name, input: {}, by: BY }, ctx)).workspace;
	}, context);
}

/** A session named `name` below `parent`, made as server code, working nowhere and with no model (no provider). */
function sessionIn(parent: WorkspaceId, name: string): Promise<WorkspaceId> {
	return t.host.root(async (ctx) => {
		const things = await ctx.get(Things, {});
		return (
			await makeWorkspace(
				things,
				SessionWorkspace,
				{ workspace: parent, name, input: { model: null, location: null }, by: BY },
				ctx,
			)
		).workspace;
	}, context);
}

it("is a place below Pi that holds a folder and a session", async () => {
	const work = await folderIn(pi, "Work");
	const info = (await t.host.get(Workspace, { workspace: work }, context)).info;
	assert.equal(info.value.kind, Folder.name);
	assert.equal(info.value.name, "Work");
	assert.equal(info.value.parent, pi);

	const deep = await folderIn(work, "Deep work");
	const deepInfo = (await t.host.get(Workspace, { workspace: deep }, context)).info.value;
	assert.equal(deepInfo.kind, Folder.name);
	assert.equal(deepInfo.parent, work);

	const chat = await sessionIn(work, "Chat");
	const chatInfo = (await t.host.get(Workspace, { workspace: chat }, context)).info.value;
	assert.equal(chatInfo.kind, SessionWorkspace.name);
	assert.equal(chatInfo.parent, work);
});

it("holds no folder inside a session: a leaf", async () => {
	const chat = await sessionIn(pi, "Chat");
	await refused(folderIn(chat, "Nowhere"), "invalid");
});

it("lets an Editor of a folder make one there, and a Viewer not", async () => {
	const work = await folderIn(pi, "Work");
	const ann = await person(t, { name: "Ann", in: [work], role: "editor" }, context);
	const leo = await person(t, { name: "Leo", in: [work], role: "viewer" }, context);
	const annMade = await t.host.root(
		async (ctx) => {
			const ref = await ctx.get(Workspace, { workspace: work });
			const makes = await until(ref.makes!, () => true, within("Ann's makes", ctx));
			assert.ok(makes.includes(Folder.name), "an Editor is offered the folder kind here");
			return (await ref.makeWorkspace!({ kind: Folder.name, name: "Ann's", input: {} }, ctx)).workspace;
		},
		context,
		{ principal: ann },
	);
	assert.equal((await t.host.get(Workspace, { workspace: annMade }, context)).info.value.parent, work);
	const leoGets = await t.host.root(
		async (ctx) => {
			const ref = await ctx.get(Workspace, { workspace: work });
			const makes = await until(ref.makes!, () => true, within("Leo's makes", ctx));
			return { makes, canMake: ref.makeWorkspace !== undefined };
		},
		context,
		{ principal: leo },
	);
	assert.ok(!leoGets.makes.includes(Folder.name), "a Viewer is offered no folder kind here");
	assert.equal(leoGets.canMake, false, "and no make method");
});
