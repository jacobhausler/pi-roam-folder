// Drag and drop in the Coding rail: a session or place row dragged onto a place row (a folder, a project) moves
// there; dragged onto "Move to Global" it moves to Global. A folder goes with everything in it. The stock rail's
// rows are read by their data-coding-* marks; the move is Pi's own (`Workspace.moveWorkspace`, with its preview and
// default options).

import { Button } from "@earendil-works/elanor-react";
import {
	type Context,
	type KindName,
	PI_WORKSPACE,
	type PiRoamPrincipal,
	Workspace,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import {
	ArrowUpwardIcon,
	ConfirmSheet,
	ErrorLine,
	useAction,
	useHost,
	useMessages,
	useNames,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useMove, useMoveRead } from "@earendil-works/pi-roam/v1/web/kit";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { messages } from "./messages.ts";

const INFO = ["info"] as const;

/** What a drop moves: the fields Pi's `useMove` and `useMoveRead` read, and the names the confirm shows. */
type Drop = {
	readonly moving: "workspace";
	readonly kind: KindName;
	readonly workspace: WorkspaceId;
	readonly parent: WorkspaceId;
	readonly to: WorkspaceId;
	readonly name: string;
	readonly destination: string;
};

/** The row a drag started on: its workspace, its link and its place item (`undefined` for a pinned session). */
type Source = {
	readonly workspace: WorkspaceId;
	readonly anchor: HTMLAnchorElement;
	readonly item: HTMLElement | undefined;
	readonly parent: WorkspaceId | undefined;
};

/**
 * What a drop at `event` targets: a place row's workspace (its row element), or the "Move to Global" zone for the
 * root workspace; `undefined` where the drop means nothing (not a place row, the source itself or its parent, or a
 * place inside the dragged place).
 */
function dropTargetOf(
	event: DragEvent,
	rail: HTMLElement,
	source: Source,
	global: WorkspaceId | undefined,
): { readonly to: WorkspaceId; readonly el: HTMLElement } | undefined {
	const target = event.target instanceof Element ? event.target : undefined;
	if (target === undefined || !rail.contains(target)) return undefined;
	const rootZone = target.closest<HTMLElement>("[data-local-folder-root-drop]");
	if (rootZone !== null && global !== undefined) {
		if (source.workspace === global || source.parent === global) return undefined;
		return { to: global, el: rootZone };
	}
	const link = target.closest<HTMLAnchorElement>("a[data-coding-row]");
	const item = link?.closest<HTMLElement>("[data-coding-item]");
	if (link === null || link === undefined || item === null || item === undefined) return undefined;
	if (item.dataset.codingItemOf !== "place") return undefined;
	const to = item.dataset.codingItem as WorkspaceId | undefined;
	if (to === undefined || to === source.workspace || to === source.parent) return undefined;
	if (source.item !== undefined && source.item !== item && source.item.contains(item)) return undefined;
	return { to, el: link.parentElement ?? link };
}

/** A drop's move: waits for Pi's preview of what the move takes, moves at once when it takes nothing, else asks. */
function DropMove({
	drop,
	finish,
	fail,
}: {
	readonly drop: Drop;
	readonly finish: () => void;
	readonly fail: (error: string) => void;
}) {
	const mover = useMove(drop);
	const read = useMoveRead(drop, drop.to);
	const action = useAction(mover.owner);
	const { t } = useMessages(messages);
	const [confirm, setConfirm] = useState<(ctx: Context) => Promise<void>>();
	const started = useRef(false);
	useEffect(() => {
		if (started.current || read.kind === "loading") return;
		started.current = true;
		if (read.kind !== "ready") {
			fail(read.kind === "failed" ? read.error : (read.why ?? t("moveFailed")));
			finish();
			return;
		}
		const offers = read.offers.filter((offer) => offer.byDefault);
		const move = async (ctx: Context) => {
			await mover.move(drop.to, ctx);
			for (const offer of offers) await offer.run(ctx);
		};
		if (read.takesNothing) {
			void action.run(move).then((result) => {
				if (result.kind === "failed") fail(result.error);
				finish();
			});
		} else {
			setConfirm(() => move);
		}
	}, [action, drop, fail, finish, mover, read, t]);
	if (confirm === undefined) return null;
	return (
		<ConfirmSheet
			act={t("moveConfirmAct")}
			onClose={finish}
			onConfirm={(ctx) => confirm(ctx)}
			text={t("moveConfirmText")}
			title={t("moveConfirmTitle", drop.name, drop.destination)}
		/>
	);
}

/**
 * The rail's drag and drop: a section in the rail's header (it draws only while a row is dragged: the "Move to
 * Global" target, and the confirm a move that takes something away asks).
 */
export function RailDrag() {
	const anchor = useRef<HTMLSpanElement>(null);
	const [source, setSource] = useState<Source>();
	const [moves, setMoves] = useState<readonly Drop[]>([]);
	const [error, setError] = useState<string>();
	const names = useNames();
	const { t } = useMessages(messages);
	const host = useHost<PiRoamPrincipal>();
	const action = useAction();
	const pi = useWorkspace(PI_WORKSPACE, INFO);
	const global = pi.kind === "ready" ? pi.held.data.info : undefined;
	const pending = useRef(new Set<WorkspaceId>());

	const fail = (message: string) => setError(message);
	const finish = (drop: Drop) => {
		pending.current.delete(drop.workspace);
		setMoves((current) => current.filter((item) => item !== drop));
	};

	const move = useEffectEvent(async (workspace: WorkspaceId, to: WorkspaceId) => {
		if (pending.current.has(workspace)) return;
		pending.current.add(workspace);
		setError(undefined);
		const result = await action.overlap(async (ctx) => {
			async function infoOf(id: WorkspaceId) {
				const ref = await host.get(Workspace, { workspace: id }, ctx);
				try {
					return ref.info.value;
				} finally {
					ref.release();
				}
			}
			const info = await infoOf(workspace);
			if (!info.present || info.parent === null || info.parent === to) return undefined;
			const target = await infoOf(to);
			if (!target.present) return undefined;
			const drop: Drop = {
				moving: "workspace",
				kind: info.kind,
				workspace,
				parent: info.parent,
				to,
				name: info.name,
				destination: names.place(target.kind, target.name),
			};
			return drop;
		});
		if (result.kind === "done") {
			const drop = result.value;
			if (drop !== undefined) {
				setMoves((current) => [...current, drop]);
				return;
			}
		}
		pending.current.delete(workspace);
		if (result.kind === "failed") fail(result.error);
	});

	useEffect(() => {
		const rail = anchor.current?.closest<HTMLElement>("[data-coding-rail]");
		if (rail === null || rail === undefined) return;
		const railEl: HTMLElement = rail;
		const doc = railEl.ownerDocument;
		let sourceNow: Source | undefined;
		let marked: HTMLElement | undefined;
		let shadow = "";
		function mark(row?: HTMLElement) {
			if (marked === row) return;
			if (marked !== undefined) marked.style.boxShadow = shadow;
			marked = row;
			if (row !== undefined) {
				shadow = row.style.boxShadow;
				row.style.boxShadow =
					"inset 0 0 0 var(--semantic-dimension-border-width-medium) var(--semantic-color-focus-halo, Highlight)";
			}
		}
		function clear() {
			mark();
			sourceNow = undefined;
			setSource(undefined);
		}
		function start(event: DragEvent) {
			clear();
			if (!railEl.closest('[data-coding-app="desktop"]')) return;
			const target = event.target;
			if (!(target instanceof Element) || !railEl.contains(target) || !event.dataTransfer) return;
			const link = target.closest<HTMLAnchorElement>("a[data-coding-row]");
			if (link === null || !railEl.contains(link)) return;
			const item = link.closest<HTMLElement>("[data-coding-item]") ?? undefined;
			const pinned = item === undefined && link.closest<HTMLElement>("[data-coding-pinned-item]") !== null;
			if (item === undefined && !pinned) return;
			if (item !== undefined && item.dataset.codingItemOf !== "place" && item.dataset.codingItemOf !== "session")
				return;
			const workspace = link.dataset.codingRow as WorkspaceId | undefined;
			if (workspace === undefined) return;
			const parent = link.closest<HTMLElement>("[data-coding-level]")?.dataset.codingLevel as
				| WorkspaceId
				| undefined;
			sourceNow = { workspace, anchor: link, item, parent };
			setSource(sourceNow);
			setError(undefined);
			// The row's link drag also carries its mention; a move is offered on place rows and the root zone.
			event.dataTransfer.effectAllowed = "copyMove";
		}
		function over(event: DragEvent) {
			if (sourceNow === undefined || !railEl.contains(sourceNow.anchor) || !event.dataTransfer) return;
			const hit = dropTargetOf(event, railEl, sourceNow, global?.workspace);
			if (hit === undefined) {
				mark();
				return;
			}
			event.preventDefault();
			event.dataTransfer.dropEffect = "move";
			mark(hit.el);
			if (event.type === "drop") {
				event.stopPropagation();
				const { workspace } = sourceNow;
				clear();
				void move(workspace, hit.to);
			}
		}
		function leave(event: DragEvent) {
			if (!(event.relatedTarget instanceof Node && marked?.contains(event.relatedTarget))) mark();
		}
		function end() {
			clear();
		}
		doc.addEventListener("dragstart", start);
		railEl.addEventListener("dragenter", over);
		railEl.addEventListener("dragover", over);
		railEl.addEventListener("dragleave", leave);
		railEl.addEventListener("drop", over);
		doc.addEventListener("drop", end);
		doc.addEventListener("dragend", clear, true);
		return () => {
			clear();
			doc.removeEventListener("dragstart", start);
			railEl.removeEventListener("dragenter", over);
			railEl.removeEventListener("dragover", over);
			railEl.removeEventListener("dragleave", leave);
			railEl.removeEventListener("drop", over);
			doc.removeEventListener("drop", end);
			doc.removeEventListener("dragend", clear, true);
		};
	}, [global?.workspace]);

	// While dragging, the "Move to Global" target takes Search's row, so the rail's rows don't shift under the pointer.
	const showRoot =
		source !== undefined &&
		global !== undefined &&
		global.present &&
		source.workspace !== global.workspace &&
		source.parent !== global.workspace;
	const rootDrop =
		showRoot && global !== undefined ? (
			<Button
				data-local-folder-root-drop={global.workspace}
				hierarchy="tertiary"
				iconStart={<ArrowUpwardIcon />}
				style={{
					minBlockSize:
						"calc(var(--semantic-dimension-size-medium) + var(--semantic-dimension-space-gap-small) + var(--semantic-dimension-space-gap-x-small))",
					marginBlockEnd: "calc(-1 * var(--semantic-dimension-space-gap-small))",
					background: "var(--semantic-color-background-fill-secondary-information)",
					color: "var(--semantic-color-text-on-secondary-fill-information)",
					outline: "var(--semantic-dimension-border-width-small) dashed var(--semantic-color-border-information)",
					outlineOffset: "calc(-1 * var(--semantic-dimension-border-width-small))",
				}}
				tabIndex={-1}
			>
				{t("moveTo", names.place(global.kind, global.name))}
			</Button>
		) : null;
	useLayoutEffect(() => {
		if (!showRoot) return;
		const search = anchor.current
			?.closest("[data-coding-rail-actions]")
			?.querySelector<HTMLElement>("[data-command-menu-button]");
		const header = search?.closest<HTMLElement>("[data-coding-rail-actions]");
		if (search === null || search === undefined || header === null || header === undefined) return;
		const display = search.style.display;
		const margin = header.style.marginBlockStart;
		search.style.display = "none";
		header.style.marginBlockStart = "calc(-1 * var(--semantic-dimension-space-gap-x-small))";
		return () => {
			search.style.display = display;
			header.style.marginBlockStart = margin;
		};
	}, [showRoot]);
	return (
		<>
			<span hidden ref={anchor} />
			{error === undefined ? null : <ErrorLine text={error} />}
			{rootDrop}
			{moves.map((drop) => (
				<DropMove drop={drop} fail={fail} finish={() => finish(drop)} key={drop.workspace} />
			))}
		</>
	);
}
