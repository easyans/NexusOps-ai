import { DEMO_USERS, useRole, type RoleKey } from "../lib/role";
import { cx } from "./Badges";

export type Tab = "portal" | "workspace" | "knowledge";

const TABS: Record<RoleKey, { id: Tab; label: string }[]> = {
  EMPLOYEE: [{ id: "portal", label: "My Tickets" }],
  TECH_LEAD: [
    { id: "workspace", label: "Triage Workspace" },
    { id: "knowledge", label: "Knowledge Base" },
  ],
};

export function Navbar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const { role, setRole } = useRole();
  const user = DEMO_USERS[role];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-6 px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500 text-sm font-bold">N</div>
          <span className="font-semibold tracking-tight">
            NexusOps <span className="text-indigo-300">AI</span>
          </span>
        </div>

        <nav className="flex gap-1">
          {TABS[role].map((t) => (
            <button
              key={t.id}
              onClick={() => onTab(t.id)}
              className={cx(
                "rounded-md px-3 py-1.5 text-sm font-medium transition",
                tab === t.id ? "bg-white/10 text-white" : "text-slate-400 hover:text-white",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-xs text-slate-400 md:block">
            Signed in as <span className="font-medium text-slate-200">{user.email}</span>
          </span>
          <div role="radiogroup" aria-label="Demo role" className="flex rounded-lg bg-slate-800 p-0.5 ring-1 ring-slate-700">
            {(Object.keys(DEMO_USERS) as RoleKey[]).map((r) => (
              <button
                key={r}
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cx(
                  "rounded-md px-3 py-1 text-xs font-semibold transition",
                  role === r
                    ? r === "TECH_LEAD"
                      ? "bg-indigo-500 text-white shadow"
                      : "bg-emerald-500 text-white shadow"
                    : "text-slate-400 hover:text-white",
                )}
              >
                {DEMO_USERS[r].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
