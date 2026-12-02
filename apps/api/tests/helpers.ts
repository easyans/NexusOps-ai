import { sql } from "drizzle-orm";
import { buildApp } from "../src/app.js";
import { db } from "../src/db/client.js";
import { knowledgeDocs, users } from "../src/db/schema.js";
import { fakeEmbed } from "./fake-gemini.js";

export const EMPLOYEE = "employee@nexusops.demo";
export const LEAD = "lead@nexusops.demo";

export const TEST_RUNBOOKS = [
  { sopCode: "SOP-101", title: "VPN disconnects or fails to connect", content: "GlobalProtect VPN gateway client update" },
  { sopCode: "SOP-105", title: "Site-wide network outage", content: "office floor network outage switch uplink DHCP DNS" },
  { sopCode: "SOP-106", title: "Swollen laptop battery", content: "laptop battery swelling power off fireproof container" },
];

export async function resetDb() {
  await db.execute(sql`truncate table tickets, knowledge_docs, users restart identity cascade`);
  await db.insert(users).values([
    { name: "Demo Employee", email: EMPLOYEE, role: "EMPLOYEE", department: "Finance" },
    { name: "Demo IT Lead", email: LEAD, role: "TECH_LEAD", department: "IT Service Desk" },
  ]);
  await db.insert(knowledgeDocs).values(
    TEST_RUNBOOKS.map((r) => ({ ...r, embedding: fakeEmbed(`${r.title}\n${r.content}`) })),
  );
}

export async function createTestApp() {
  return buildApp({ logger: false });
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;

export async function createTicket(app: TestApp, title: string, description: string, email = EMPLOYEE) {
  const res = await app.inject({
    method: "POST",
    url: "/tickets",
    headers: { "x-user-email": email },
    payload: { title, description },
  });
  return { res, body: res.json() };
}
