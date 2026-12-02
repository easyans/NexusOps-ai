import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../src/db/client.js";
import { tickets } from "../src/db/schema.js";
import { FAIL_TRIAGE_MARKER } from "./fake-gemini.js";
import { LEAD, createTestApp, createTicket, resetDb, type TestApp } from "./helpers.js";

let app: TestApp;

beforeAll(async () => {
  app = await createTestApp();
});
afterAll(() => app.close());
beforeEach(resetDb);

describe("POST /tickets", () => {
  it("creates a ticket and stores the AI triage with cited runbooks", async () => {
    const { res, body } = await createTicket(
      app,
      "VPN keeps disconnecting",
      "GlobalProtect VPN gateway drops every few minutes from home",
    );

    expect(res.statusCode).toBe(201);
    expect(body.triage).toMatchObject({ priority: "P2", category: "NETWORK", citedSopCodes: ["SOP-101"] });
    expect(body.ticket).toMatchObject({ status: "OPEN", priority: "P2", aiConfidence: 0.9 });
    expect(body.ticket.citedDocIds).toHaveLength(1);
    expect(body.ticket.createdBy).toEqual(expect.any(String));
    expect(body.ticket).not.toHaveProperty("embedding");

    const [row] = await db.select().from(tickets).where(eq(tickets.id, body.ticket.id));
    expect(row.embedding).toHaveLength(768);
  });

  it("rejects invalid input with 400 and field-level issues", async () => {
    const res = await app.inject({ method: "POST", url: "/tickets", payload: { title: "hi" } });

    expect(res.statusCode).toBe(400);
    expect(res.json().issues.map((i: { path: string[] }) => i.path[0])).toEqual(
      expect.arrayContaining(["title", "description"]),
    );
  });

  it("still saves the ticket when AI triage fails", async () => {
    const { res, body } = await createTicket(app, `Printer jammed ${FAIL_TRIAGE_MARKER}`, "Level 2 printer is jammed again");

    expect(res.statusCode).toBe(201);
    expect(body.triage).toBeNull();
    expect(body.triageError).toMatch(/retry/i);
    expect(body.ticket).toMatchObject({ priority: null, aiConfidence: null });

    const listed = (await app.inject({ url: "/tickets" })).json();
    expect(listed.map((t: { id: string }) => t.id)).toContain(body.ticket.id);
  });

  it("filters to the caller's own tickets with mine=true", async () => {
    await createTicket(app, "Employee VPN issue", "GlobalProtect VPN not connecting at all");
    await createTicket(app, "Lead laptop issue", "Laptop battery swelling under keyboard", LEAD);

    const res = await app.inject({ url: "/tickets?mine=true", headers: { "x-user-email": LEAD } });

    expect(res.json().map((t: { title: string }) => t.title)).toEqual(["Lead laptop issue"]);
  });
});
