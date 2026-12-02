import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { EMPLOYEE, LEAD, createTestApp, createTicket, resetDb, type TestApp } from "./helpers.js";

let app: TestApp;
let ticketId: string;

const RESOLUTION = "Replaced the faulty uplink cable on the level 4 switch and confirmed DHCP leases.";

beforeAll(async () => {
  app = await createTestApp();
});
afterAll(() => app.close());
beforeEach(async () => {
  await resetDb();
  ticketId = (await createTicket(app, "Floor network down", "Docklands level 4 office network outage")).body.ticket.id;
});

const approve = (headers: Record<string, string>, id = ticketId) =>
  app.inject({ method: "POST", url: `/tickets/${id}/approve`, headers, payload: { resolution: RESOLUTION } });

describe("POST /tickets/:id/approve (RBAC)", () => {
  it("returns 403 when no user is identified", async () => {
    const res = await approve({});
    expect(res.statusCode).toBe(403);
  });

  it("returns 403 for an EMPLOYEE", async () => {
    const res = await approve({ "x-user-email": EMPLOYEE });
    expect(res.statusCode).toBe(403);

    const ticket = (await app.inject({ url: `/tickets/${ticketId}` })).json();
    expect(ticket.status).toBe("OPEN");
  });

  it("lets a TECH_LEAD resolve the ticket and save the fix to the knowledge base", async () => {
    const res = await approve({ "x-user-email": LEAD });

    expect(res.statusCode).toBe(200);
    expect(res.json().ticket).toMatchObject({ status: "RESOLVED", resolvedAt: expect.any(String) });
    expect(res.json().knowledgeDoc.sopCode).toBe(`HITL-${ticketId.slice(0, 8)}`);

    const docs = (await app.inject({ url: "/knowledge" })).json();
    expect(docs).toContainEqual(expect.objectContaining({ sourceType: "HITL_APPROVED", content: expect.stringContaining(RESOLUTION) }));
  });

  it("returns 404 for an unknown ticket", async () => {
    const res = await approve({ "x-user-email": LEAD }, randomUUID());
    expect(res.statusCode).toBe(404);
  });
});
