"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

import {
  BackIcon,
  CheckIcon,
  DownloadIcon,
  ShareIcon,
  SpinnerIcon,
  UsersIcon,
} from "@/components/icons";
import { RoleBadge } from "@/components/role-badge";
import { apiFetch } from "@/lib/client";
import type { Collaborator, DocumentDetail } from "@/lib/types";

import { EditorToolbar } from "./editor-toolbar";
import { ShareDialog } from "./share-dialog";

type SaveStatus = "saved" | "dirty" | "saving" | "error";
type PendingPatch = { title?: string; contentHtml?: string };

function SaveIndicator({
  status,
  error,
}: {
  status: SaveStatus;
  error: string | null;
}) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
        <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
        Saving…
      </span>
    );
  }
  if (status === "dirty") {
    return <span className="text-[11px] text-amber-600">Unsaved changes</span>;
  }
  if (status === "error") {
    return (
      <span
        className="max-w-48 truncate text-[11px] text-rose-600"
        title={error ?? "Save failed"}
      >
        {error ?? "Save failed"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
      <CheckIcon className="h-3.5 w-3.5" />
      Saved
    </span>
  );
}

function AccessBanner({
  access,
  ownerName,
}: {
  access: DocumentDetail["access"];
  ownerName: string;
}) {
  if (access === "viewer") {
    return (
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
        <UsersIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p>
          <span className="font-semibold">View only.</span> This document was
          shared by {ownerName}. Ask the owner if you need edit access.
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs leading-5 text-indigo-900">
      <UsersIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
      <p>
        <span className="font-semibold">Shared with you.</span> {ownerName} gave
        you edit access to this document.
      </p>
    </div>
  );
}

export function DocumentEditor({ detail }: { detail: DocumentDetail }) {
  const { document, access, owner, collaborators: initialCollaborators } = detail;
  const canEdit = access !== "viewer";
  const documentId = document.id;

  const [title, setTitle] = useState(document.title);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [collaborators, setCollaborators] =
    useState<Collaborator[]>(initialCollaborators);
  const [shareOpen, setShareOpen] = useState(false);

  const pendingRef = useRef<PendingPatch | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const queuedRef = useRef(false);
  const mountedRef = useRef(true);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    if (!canEdit) {
      return;
    }
    if (savingRef.current) {
      queuedRef.current = true;
      return;
    }

    const patch = pendingRef.current;
    if (!patch) {
      return;
    }

    pendingRef.current = null;
    savingRef.current = true;
    if (mountedRef.current) {
      setStatus("saving");
      setSaveError(null);
    }

    let succeeded = false;
    try {
      await apiFetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
        keepalive: true,
      });
      succeeded = true;
      if (mountedRef.current) {
        setStatus("saved");
      }
    } catch (cause) {
      pendingRef.current = { ...patch, ...(pendingRef.current ?? {}) };
      if (mountedRef.current) {
        setStatus("error");
        setSaveError(
          cause instanceof Error ? cause.message : "Could not save changes.",
        );
      }
    } finally {
      savingRef.current = false;
      const hasMore = queuedRef.current || pendingRef.current !== null;
      queuedRef.current = false;
      if (succeeded && hasMore) {
        void flushRef.current();
      }
    }
  }, [canEdit, documentId]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  function markDirty(patch: PendingPatch) {
    pendingRef.current = { ...(pendingRef.current ?? {}), ...patch };
    setStatus("dirty");
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void flushRef.current();
    }, 900);
  }

  function flushNow() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    void flushRef.current();
  }

  const editor = useEditor({
    immediatelyRender: false,
    editable: canEdit,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder: "Start writing…",
      }),
    ],
    content: document.contentHtml,
    editorProps: {
      attributes: {
        class: "focus:outline-none",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: current }) => {
      if (!canEdit) {
        return;
      }
      markDirty({ contentHtml: current.getHTML() });
    },
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const patch = pendingRef.current;
      if (patch && canEdit) {
        void fetch(`/api/documents/${documentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
          keepalive: true,
        }).catch(() => undefined);
      }
    };
  }, [canEdit, documentId]);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (pendingRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        void flushRef.current();
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function updateTitle(value: string) {
    setTitle(value);
    markDirty({ title: value });
  }

  async function exportMarkdown(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (canEdit) {
      await flushRef.current();
    }
    const link = window.document.createElement("a");
    link.href = `/api/documents/${documentId}/export`;
    link.download = "";
    link.rel = "noopener";
    window.document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const sharedCount = collaborators.filter((person) => !person.isOwner).length;

  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-16 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <BackIcon className="h-4 w-4" />
            Documents
          </Link>

          <div className="flex items-center gap-2">
            {canEdit ? (
              <SaveIndicator status={status} error={saveError} />
            ) : (
              <RoleBadge role="viewer" />
            )}
            {canEdit ? (
              <button
                type="button"
                onClick={flushNow}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Save
              </button>
            ) : null}
            <a
              href={`/api/documents/${documentId}/export`}
              onClick={exportMarkdown}
              title="Download as Markdown"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <DownloadIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export .md</span>
            </a>
            {access === "owner" ? (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-500"
              >
                <ShareIcon className="h-3.5 w-3.5" />
                Share
                {sharedCount > 0 ? ` · ${sharedCount}` : ""}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {access !== "owner" ? (
          <AccessBanner access={access} ownerName={owner.name} />
        ) : null}

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-5 sm:px-10 sm:py-7">
            <input
              value={title}
              onChange={(event) => updateTitle(event.target.value)}
              onBlur={flushNow}
              readOnly={!canEdit}
              maxLength={200}
              placeholder="Untitled document"
              aria-label="Document title"
              className="w-full bg-transparent text-2xl font-semibold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 read-only:cursor-default sm:text-3xl"
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-slate-500">
              <span>Owned by {owner.name}</span>
              <span aria-hidden="true">·</span>
              <RoleBadge role={access} />
              {access === "owner" && sharedCount > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Shared with {sharedCount}{" "}
                    {sharedCount === 1 ? "person" : "people"}
                  </span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span>{canEdit ? "Autosaves as you type" : "Read only"}</span>
            </div>
          </div>

          {canEdit ? <EditorToolbar editor={editor} /> : null}

          <div className="px-6 py-6 sm:px-10 sm:py-8">
            <div className="doc-editor">
              <EditorContent editor={editor} />
            </div>
          </div>
        </article>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          {canEdit
            ? "Changes save automatically. Press ⌘/Ctrl + S to save now."
            : "You are viewing this document read-only."}
        </p>
      </main>

      {shareOpen ? (
        <ShareDialog
          documentId={documentId}
          collaborators={collaborators}
          onClose={() => setShareOpen(false)}
          onCollaboratorsChange={setCollaborators}
        />
      ) : null}
    </div>
  );
}
