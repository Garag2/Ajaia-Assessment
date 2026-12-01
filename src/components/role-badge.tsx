import { cn } from "@/lib/cx";
import type { AccessRole } from "@/lib/types";

const LABELS: Record<AccessRole, string> = {
  owner: "Owner",
  editor: "Can edit",
  viewer: "View only",
};

const STYLES: Record<AccessRole, string> = {
  owner: "bg-slate-100 text-slate-600 ring-slate-500/10",
  editor: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  viewer: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

export function RoleBadge({
  role,
  className,
}: {
  role: AccessRole;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        STYLES[role],
        className,
      )}
    >
      {LABELS[role]}
    </span>
  );
}
