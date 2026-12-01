import { NextResponse } from "next/server";

import { errorResponse, handleRouteError, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getStore, StoreError } from "@/lib/store";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to view this document.", 401);
    }
    const { id } = await params;
    const store = await getStore();
    const detail = await store.getDocumentForUser(id, user.id);
    if (!detail) {
      return errorResponse("Document not found.", 404);
    }
    return NextResponse.json(detail);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to edit this document.", 401);
    }
    const { id } = await params;
    const body = await readJson(request);
    if (body.title !== undefined && typeof body.title !== "string") {
      throw new StoreError("Title must be text.");
    }
    if (body.contentHtml !== undefined && typeof body.contentHtml !== "string") {
      throw new StoreError("Document content must be text.");
    }

    const store = await getStore();
    const document = await store.updateDocument(id, user.id, {
      title: body.title,
      contentHtml: body.contentHtml,
    });
    return NextResponse.json({ document });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to delete this document.", 401);
    }
    const { id } = await params;
    const store = await getStore();
    await store.deleteDocument(id, user.id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
