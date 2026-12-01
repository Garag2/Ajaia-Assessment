"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiFetch } from "@/lib/client";

import { PlusIcon } from "./icons";

export function NewDocumentButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createDocument() {
    setBusy(true);
    setError(null);
    try {
      const data = await apiFetch<{ document: { id: string } }>("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      router.push(`/documents/${data.document.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the document.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={createDocument}
        disabled={busy}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
      >
        <PlusIcon className="h-4 w-4" />
        {busy ? "Creating…" : "New document"}
      </button>
      {error ? <p className="mt-1 text-[11px] text-rose-600">{error}</p> : null}
    </div>
  );
}
