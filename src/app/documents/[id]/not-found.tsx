import Link from "next/link";

import { FileIcon } from "@/components/icons";

export default function DocumentNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
        <FileIcon className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="mt-4 text-lg font-semibold text-slate-900">
          Document not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          It may have been deleted, or you do not have access to it with the
          current account.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          Back to documents
        </Link>
      </div>
    </div>
  );
}
