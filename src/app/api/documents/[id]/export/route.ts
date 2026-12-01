import { NextResponse } from "next/server";

import { errorResponse, handleRouteError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  documentToMarkdown,
  markdownFilename,
} from "@/lib/export-markdown";
import { getStore } from "@/lib/store";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to export a document.", 401);
    }

    const { id } = await params;
    const store = await getStore();
    const detail = await store.getDocumentForUser(id, user.id);
    if (!detail) {
      return errorResponse("Document not found.", 404);
    }

    const markdown = documentToMarkdown(
      detail.document.title,
      detail.document.contentHtml,
    );
    const filename = markdownFilename(detail.document.title);

    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
