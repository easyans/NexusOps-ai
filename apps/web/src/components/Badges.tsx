import type { IconType } from "react-icons";
import { LuCloud, LuKeyRound, LuLaptop, LuWifi, LuZap } from "react-icons/lu";
import type { Category, Priority, TicketStatus } from "@nexusops/shared";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function confidenceTone(score: number) {
  if (score >= 0.85) {
    return { label: "High", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", bar: "bg-emerald-500", text: "text-emerald-600" };
  }
  if (score < 0.7) {
    return { label: "Low", cls: "bg-amber-50 text-amber-800 ring-amber-600/25", bar: "bg-amber-500", text: "text-amber-600" };
  }
  return { label: "Medium", cls: "bg-sky-50 text-sky-700 ring-sky-600/20", bar: "bg-sky-500", text: "text-sky-600" };
}

export function ConfidenceBadge({ score, size = "sm" }: { score: number | null; size?: "sm" | "lg" }) {
  if (score == null) {
    return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Not triaged</span>;
  }
  const tone = confidenceTone(score);
  const pct = Math.round(score * 100);
  return (
    <span
      title={`${tone.label} AI confidence`}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset",
        tone.cls,
        size === "lg" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs",
      )}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full", tone.bar)} />
      {pct}% {size === "lg" && <span className="font-medium opacity-80">{tone.label} confidence</span>}
    </span>
  );
}

const PRIORITY_CLS: Record<Priority, string> = {
  P1: "bg-red-600 text-white",
  P2: "bg-orange-100 text-orange-800",
  P3: "bg-yellow-100 text-yellow-800",
  P4: "bg-slate-100 text-slate-600",
};

export function PriorityTag({ priority }: { priority: Priority | null }) {
  if (!priority) return <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-400">—</span>;
  return <span className={cx("rounded px-1.5 py-0.5 text-xs font-bold", PRIORITY_CLS[priority])}>{priority}</span>;
}

const CATEGORY_ICON: Record<Category, IconType> = {
  NETWORK: LuWifi,
  CLOUD: LuCloud,
  ACCESS: LuKeyRound,
  HARDWARE: LuLaptop,
};

export function CategoryTag({ category }: { category: Category | null }) {
  if (!category) return null;
  const Icon = CATEGORY_ICON[category];
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
      <Icon aria-hidden className="h-3.5 w-3.5" />
      {category.charAt(0) + category.slice(1).toLowerCase()}
    </span>
  );
}

const STATUS: Record<TicketStatus, { label: string; cls: string }> = {
  OPEN: { label: "Open", cls: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  IN_PROGRESS: { label: "In progress", cls: "bg-violet-50 text-violet-700 ring-violet-600/20" },
  RESOLVED: { label: "Resolved", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
};

export function StatusPill({ status }: { status: TicketStatus }) {
  return (
    <span className={cx("rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", STATUS[status].cls)}>
      {STATUS[status].label}
    </span>
  );
}

export function ClusterBadge({ size, compact = false }: { size: number; compact?: boolean }) {
  if (size < 2) return null;
  return (
    <span
      title="Similar open reports from the last 24 hours, grouped as one incident"
      className={cx(
        "inline-flex items-center gap-1 rounded-md bg-rose-50 font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/25",
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-1 text-xs",
      )}
    >
      <LuZap aria-hidden className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      Major Incident Cluster ({size} related tickets)
    </span>
  );
}

export function SourceBadge({ sourceType }: { sourceType: "OFFICIAL_SOP" | "HITL_APPROVED" }) {
  return sourceType === "OFFICIAL_SOP" ? (
    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">Official SOP</span>
  ) : (
    <span className="rounded-md bg-fuchsia-50 px-2 py-0.5 text-xs font-medium text-fuchsia-700 ring-1 ring-inset ring-fuchsia-600/20">
      Learned fix
    </span>
  );
}

export { cx };
