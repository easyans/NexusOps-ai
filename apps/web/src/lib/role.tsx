import { createContext, useContext, useState, type ReactNode } from "react";
import { setActiveEmail } from "./api";

export type RoleKey = "EMPLOYEE" | "TECH_LEAD";

export const DEMO_USERS: Record<RoleKey, { email: string; name: string; label: string }> = {
  EMPLOYEE: { email: "employee@nexusops.demo", name: "Demo Employee", label: "Employee View" },
  TECH_LEAD: { email: "lead@nexusops.demo", name: "Demo IT Lead", label: "Tech Lead View" },
};

const STORAGE_KEY = "nexusops.role";

function initialRole(): RoleKey {
  const saved = localStorage.getItem(STORAGE_KEY);
  const role: RoleKey = saved === "TECH_LEAD" ? "TECH_LEAD" : "EMPLOYEE";
  setActiveEmail(DEMO_USERS[role].email);
  return role;
}

const RoleContext = createContext<{ role: RoleKey; setRole: (r: RoleKey) => void } | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>(initialRole);

  const setRole = (next: RoleKey) => {
    setActiveEmail(DEMO_USERS[next].email);
    localStorage.setItem(STORAGE_KEY, next);
    setRoleState(next);
  };

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside RoleProvider");
  return ctx;
}
