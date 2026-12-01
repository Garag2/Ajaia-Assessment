import Link from "next/link";

import type { User } from "@/lib/types";

import { Avatar } from "./avatar";
import { LogoMark } from "./icons";
import { LogoutButton } from "./logout-button";

export function AppHeader({ user }: { user: User }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">
              Ajaia Docs
            </span>
            <span className="block text-[11px] text-slate-500">
              Document workspace
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Avatar name={user.name} color={user.color} size="sm" />
            <span className="hidden leading-tight sm:block">
              <span className="block text-xs font-medium text-slate-900">
                {user.name}
              </span>
              <span className="block text-[11px] text-slate-500">
                {user.email}
              </span>
            </span>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
