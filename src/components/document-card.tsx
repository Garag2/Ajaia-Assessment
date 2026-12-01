import Link from "next/link";

import { formatDate } from "@/lib/format";
import type { DocumentSummary } from "@/lib/types";

import { DeleteDocumentButton } from "./delete-document-button";
import { RoleBadge } from "./role-badge";

export function DocumentCard({ document }: { document: DocumentSummary }) {
  const isOwner = document.access === "owner";

  return (
    <article className="group relative flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/documents/${document.id}`}
          className="min-w-0 flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <h3 className="truncate text-[15px] font-semibold text-slate-900 transition group-hover:text-indigo-700">
            {document.title}
          </h3>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <RoleBadge role={document.access} />
          {isOwner ? (
            <DeleteDocumentButton
              documentId={document.id}
              title={document.title}
            />
          ) : null}
        </div>
      </div>

      <Link
        href={`/documents/${document.id}`}
        className="mt-2 block focus:outline-none"
      >
        <p className="line-clamp-2 min-h-10 text-[13px] leading-5 text-slate-500">
          {document.excerpt || "Empty document"}
        </p>
      </Link>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="truncate">
          {isOwner
            ? document.collaboratorCount > 0
              ? `Shared with ${document.collaboratorCount} ${
                  document.collaboratorCount === 1 ? "person" : "people"
                }`
              : "Private"
            : `Shared by ${document.ownerName}`}
        </span>
        <span className="whitespace-nowrap">
          Updated {formatDate(document.updatedAt)}
        </span>
      </div>
    </article>
  );
}
