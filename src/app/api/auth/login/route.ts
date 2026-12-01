import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { handleRouteError, readJson } from "@/lib/api";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/session";
import { getStore, StoreError } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    if (typeof body.userId !== "string" || !body.userId) {
      throw new StoreError("Choose a demo account to sign in.");
    }

    const store = await getStore();
    const user = await store.getUserById(body.userId);
    if (!user) {
      throw new StoreError("That demo account does not exist.", 404);
    }

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure: new URL(request.url).protocol === "https:",
    });

    return NextResponse.json({ user });
  } catch (error) {
    return handleRouteError(error);
  }
}
