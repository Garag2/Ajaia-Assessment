import { NextResponse } from "next/server";

import { errorResponse, handleRouteError, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { getStore, StoreError } from "@/lib/store";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to manage sharing.", 401);
    }
    const { id } = await params;
    const body = await readJson(request);
    const store = await getStore();
    const collaborators = await store.shareDocument(
      id,
      user.id,
      body.email,
      body.role,
    );
    return NextResponse.json({ collaborators });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Sign in to manage sharing.", 401);
    }
    const { id } = await params;
    const targetUserId = new URL(request.url).searchParams.get("userId");
    if (!targetUserId) {
      throw new StoreError("Choose the person to remove.");
    }

    const store = await getStore();
    const collaborators = await store.removeShare(id, user.id, targetUserId);
    return NextResponse.json({ collaborators });
  } catch (error) {
    return handleRouteError(error);
  }
}
