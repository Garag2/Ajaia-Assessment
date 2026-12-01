import { AppHeader } from "@/components/app-header";
import { DocumentCard } from "@/components/document-card";
import { FileIcon, UsersIcon } from "@/components/icons";
import { ImportFileButton } from "@/components/import-file-button";
import { NewDocumentButton } from "@/components/new-document-button";
import { requireUser } from "@/lib/auth";
import { getDatabaseConnectionString } from "@/lib/database-config";
import { getStore } from "@/lib/store";
import type { DocumentSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

function DocumentSection({
  title,
  description,
  documents,
  emptyTitle,
  emptyBody,
}: {
  title: string;
  description: string;
  documents: DocumentSummary[];
  emptyTitle: string;
  emptyBody: string;
}) {
  return (
    <section className="mt-10">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
          {documents.length}
        </span>
      </div>

      {documents.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
          <FileIcon className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">{emptyTitle}</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
            {emptyBody}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const store = await getStore();
  const documents = await store.listDocumentsForUser(user.id);
  const owned = documents.filter((document) => document.access === "owner");
  const shared = documents.filter((document) => document.access !== "owner");

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-600">
              Workspace
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
              Documents
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Write, import, and share documents. Signed in as{" "}
              <span className="font-medium text-slate-900">{user.name}</span>.
            </p>
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-start">
            <ImportFileButton />
            <NewDocumentButton />
          </div>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs leading-5 text-indigo-900">
          <UsersIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <p>
            <span className="font-semibold">Demo workspace.</span> Log out and
            sign in as another seeded account to see the same documents from the
            other side. Imports support{" "}
            <span className="font-medium">.txt, .md, and .docx files up to 2 MB</span>.
          </p>
        </div>

        <DocumentSection
          title="Owned by you"
          description="Documents you created. Share or delete them here."
          documents={owned}
          emptyTitle="No documents yet"
          emptyBody="Create a blank document or import a .txt, .md, or .docx file to get started."
        />

        <DocumentSection
          title="Shared with you"
          description="Documents other people have given you access to."
          documents={shared}
          emptyTitle="Nothing shared with you yet"
          emptyBody="Log in as Alex, Priya, or Sam to see documents shared between the seeded accounts."
        />
      </main>

      <footer className="border-t border-slate-200 bg-white/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Ajaia Docs · assessment build</span>
          <span>
            Persistence: {getDatabaseConnectionString() ? "shared Postgres" : "local JSON file"} · Auth: seeded demo accounts
          </span>
        </div>
      </footer>
    </div>
  );
}
