import { SpinnerIcon } from "@/components/icons";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <span className="inline-flex items-center gap-2 text-sm text-slate-500">
        <SpinnerIcon className="h-4 w-4 animate-spin" />
        Loading workspace…
      </span>
    </div>
  );
}
