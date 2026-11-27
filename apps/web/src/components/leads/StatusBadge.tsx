import type { LeadStatus } from "@/lib/types";

const styles: Record<LeadStatus, string> = {
  NEW: "bg-sky-100 text-sky-700",
  CONTACTED: "bg-indigo-100 text-indigo-700",
  FOLLOW_UP: "bg-amber-100 text-amber-700",
  SITE_VISIT: "bg-violet-100 text-violet-700",
  NEGOTIATION: "bg-orange-100 text-orange-700",
  WON: "bg-emerald-100 text-emerald-700",
  LOST: "bg-slate-200 text-slate-600",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
      {status.replace("_", " ")}
    </span>
  );
}
