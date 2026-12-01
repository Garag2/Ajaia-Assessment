import { NextResponse } from "next/server";

import { errorResponse, handleRouteError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { importDocumentFromFile } from "@/lib/import-file";
import { getStore, StoreError } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to import a file.", 401);
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new StoreError("Could not read the upload. Try again.");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new StoreError("Choose a .txt, .md, .pdf, or .docx file to import.");
    }

    const imported = await importDocumentFromFile(file);
    const store = await getStore();
    const document = await store.createDocument(user.id, imported);
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
