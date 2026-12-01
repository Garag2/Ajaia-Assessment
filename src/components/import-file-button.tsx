"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { apiFetch } from "@/lib/client";

import { UploadIcon } from "./icons";

export function ImportFileButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await apiFetch<{ document: { id: string } }>(
        "/api/documents/import",
        { method: "POST", body },
      );
      router.push(`/documents/${data.document.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not import that file.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void handleFile(file);
          }
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        title="Import a .txt, .md, .pdf, or .docx file (max 2 MB)"
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
      >
        <UploadIcon className="h-4 w-4" />
        {busy ? "Importing…" : "Import file"}
      </button>
      {error ? (
        <p className="mt-1 max-w-56 text-[11px] text-rose-600">{error}</p>
      ) : null}
    </div>
  );
}
