"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { Avatar } from "@/components/avatar";
import { RoleBadge } from "@/components/role-badge";
import { SpinnerIcon, XIcon } from "@/components/icons";
import { apiFetch } from "@/lib/client";
import type { Collaborator, ShareRole } from "@/lib/types";

export function ShareDialog({
  documentId,
  collaborators,
  onClose,
  onCollaboratorsChange,
}: {
  documentId: string;
  collaborators: Collaborator[];
  onClose: () => void;
  onCollaboratorsChange: (next: Collaborator[]) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("viewer");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function addCollaborator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await apiFetch<{ collaborators: Collaborator[] }>(
        `/api/documents/${documentId}/shares`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, role }),
        },
      );
      onCollaboratorsChange(data.collaborators);
      setEmail("");
      setNotice(
        role === "editor"
          ? "They can now edit this document."
          : "They can now view this document.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not share the document.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCollaborator(person: Collaborator) {
    if (!window.confirm(`Remove ${person.name}'s access?`)) {
      return;
    }
    setRemovingId(person.userId);
    setError(null);
    setNotice(null);
    try {
      const data = await apiFetch<{ collaborators: Collaborator[] }>(
        `/api/documents/${documentId}/shares?userId=${encodeURIComponent(person.userId)}`,
        { method: "DELETE" },
      );
      onCollaboratorsChange(data.collaborators);
      setNotice(`${person.name}'s access was removed.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove access.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2
              id="share-dialog-title"
              className="text-sm font-semibold text-slate-900"
            >
              Share document
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Invite one of the seeded demo accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <form
            onSubmit={addCollaborator}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="teammate@ajaia.dev"
              aria-label="Email address"
              autoFocus
              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as ShareRole)}
              aria-label="Access level"
              className="rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
            <button
              type="submit"
              disabled={busy || !email.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {busy ? <SpinnerIcon className="h-4 w-4 animate-spin" /> : null}
              Share
            </button>
          </form>

          {error ? (
            <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {notice}
            </p>
          ) : null}

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              People with access
            </p>
            <ul className="mt-1 divide-y divide-slate-100">
              {collaborators.map((person) => (
                <li key={person.userId} className="flex items-center gap-3 py-2.5">
                  <Avatar name={person.name} color={person.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {person.name}
                      {person.isOwner ? (
                        <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                          (you)
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {person.email}
                    </p>
                  </div>
                  <RoleBadge role={person.role} />
                  {person.isOwner ? null : (
                    <button
                      type="button"
                      onClick={() => removeCollaborator(person)}
                      disabled={removingId === person.userId}
                      title={`Remove ${person.name}`}
                      aria-label={`Remove ${person.name}`}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      {removingId === person.userId ? (
                        <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XIcon className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-3 text-[11px] leading-5 text-slate-500">
            Seeded accounts: alex@ajaia.dev, priya@ajaia.dev, sam@ajaia.dev.
            Re-share an email with a different role to update their access.
          </p>
        </div>
      </div>
    </div>
  );
}
