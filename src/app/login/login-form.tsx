"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Avatar } from "@/components/avatar";
import { SpinnerIcon } from "@/components/icons";
import { apiFetch } from "@/lib/client";
import type { User } from "@/lib/types";

const DESCRIPTIONS: Record<string, string> = {
  "user-alex": "Owns two documents and shares them with the team.",
  "user-priya": "Owns a document and has view-only access to another.",
  "user-sam": "Can edit one shared document and view another.",
};

export function LoginForm({ users }: { users: User[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(userId: string) {
    setBusyId(userId);
    setError(null);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      router.push("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <ul className="divide-y divide-slate-100">
          {users.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                onClick={() => signIn(user.id)}
                disabled={busyId !== null}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-50 disabled:opacity-60"
              >
                <Avatar name={user.name} color={user.color} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {user.email}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {DESCRIPTIONS[user.id]}
                  </span>
                </span>
                {busyId === user.id ? (
                  <SpinnerIcon className="h-4 w-4 animate-spin text-indigo-500" />
                ) : (
                  <span className="text-xs font-medium text-indigo-600">
                    Sign in
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {error ? (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
