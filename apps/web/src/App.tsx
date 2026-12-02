import { useState } from "react";
import { useRole, type RoleKey } from "./lib/role";
import { Navbar, type Tab } from "./components/Navbar";
import { EmployeePortal } from "./pages/EmployeePortal";
import { TriageWorkspace } from "./pages/TriageWorkspace";
import { KnowledgeExplorer } from "./pages/KnowledgeExplorer";

export function App() {
  const { role } = useRole();
  const [tabByRole, setTabByRole] = useState<Record<RoleKey, Tab>>({ EMPLOYEE: "portal", TECH_LEAD: "workspace" });
  const tab = tabByRole[role];
  const setTab = (t: Tab) => setTabByRole((prev) => ({ ...prev, [role]: t }));

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <Navbar tab={tab} onTab={setTab} />
      <main>
        {tab === "portal" && <EmployeePortal />}
        {tab === "workspace" && <TriageWorkspace />}
        {tab === "knowledge" && <KnowledgeExplorer />}
      </main>
    </div>
  );
}
