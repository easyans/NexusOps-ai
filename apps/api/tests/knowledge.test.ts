import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { LEAD, createTestApp, createTicket, resetDb, type TestApp } from "./helpers.js";

let app: TestApp;

beforeAll(async () => {
  app = await createTestApp();
});
afterAll(() => app.close());
beforeEach(resetDb);

const search = (q: string, limit?: number) =>
  app.inject({ url: `/knowledge/search?${new URLSearchParams({ q, ...(limit ? { limit: String(limit) } : {}) })}` });

describe("GET /knowledge/search", () => {
  it("ranks the most similar runbook first with a similarity score", async () => {
    const res = await search("laptop battery swelling");

    expect(res.statusCode).toBe(200);
    const hits = res.json();
    expect(hits[0]).toMatchObject({ sopCode: "SOP-106", sourceType: "OFFICIAL_SOP" });
    expect(hits[0].similarity).toBeGreaterThan(hits[1].similarity);
    expect(hits[0]).not.toHaveProperty("embedding");
  });

  it("respects the limit parameter", async () => {
    const res = await search("network", 2);
    expect(res.json()).toHaveLength(2);
  });

  it("rejects a missing query with 400", async () => {
    const res = await app.inject({ url: "/knowledge/search" });
    expect(res.statusCode).toBe(400);
  });

  it("finds approved fixes after a tech lead saves them", async () => {
    const { body } = await createTicket(app, "Printer offline level 2", "Queue stuck for printer PRN-L2-03");
    await app.inject({
      method: "POST",
      url: `/tickets/${body.ticket.id}/approve`,
      headers: { "x-user-email": LEAD },
      payload: { resolution: "Restarted print spooler and cleared stuck printer queue" },
    });

    const hits = (await search("printer queue stuck spooler")).json();
    expect(hits[0]).toMatchObject({ sourceType: "HITL_APPROVED" });
  });
});
