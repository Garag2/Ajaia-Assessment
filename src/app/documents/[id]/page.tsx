import { notFound } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { DocumentEditor } from "@/components/editor/document-editor";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function DocumentPage({ params }: PageProps) {
  const user = await requireUser();
  const { id } = await params;
  const store = await getStore();
  const detail = await store.getDocumentForUser(id, user.id);

  if (!detail) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <AppHeader user={user} />
      <DocumentEditor detail={detail} />
    </div>
  );
}
