import { NextResponse } from "next/server";

import { errorResponse, handleRouteError, readOptionalJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getStore } from "@/lib/store";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to view documents.", 401);
    }
    const store = await getStore();
    return NextResponse.json({
      documents: await store.listDocumentsForUser(user.id),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to create a document.", 401);
    }
    const body = await readOptionalJson(request);
    const store = await getStore();
    const document = await store.createDocument(user.id, {
      title: body.title,
      contentHtml: body.contentHtml,
    });
    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
