import { redirect } from "next/navigation";

import { LogoMark } from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { SEED_USERS } from "@/lib/seed";

import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-4 sm:px-6">
        <span className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">
              Ajaia Docs
            </span>
            <span className="block text-[11px] text-slate-500">
              Document workspace
            </span>
          </span>
        </span>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-8 sm:items-center sm:pt-0">
        <div className="w-full max-w-xl">
          <div className="text-center">
            <LogoMark className="mx-auto h-12 w-12" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
              Pick a demo account
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Ajaia Docs is a small document workspace built for this
              assessment. Choose a seeded account to explore owned and shared
              documents.
            </p>
          </div>

          <div className="mt-7">
            <LoginForm users={SEED_USERS} />
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            No password required. You can switch accounts any time by logging
            out.
          </p>
        </div>
      </main>
    </div>
  );
}
