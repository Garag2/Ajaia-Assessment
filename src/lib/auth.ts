import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE } from "./session";
import { getStore } from "./store";
import type { User } from "./types";

export async function getCurrentUser(): Promise<User | null> {
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!userId) {
    return null;
  }
  const store = await getStore();
  return (await store.getUserById(userId)) ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
