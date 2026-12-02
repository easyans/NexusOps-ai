import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { db } from "../src/db/client.js";
import { tickets } from "../src/db/schema.js";
import { createTestApp, createTicket, resetDb, type TestApp } from "./helpers.js";

let app: TestApp;

beforeAll(async () => {
  app = await createTestApp();
});
afterAll(() => app.close());
beforeEach(resetDb);

const outage = (n: number) =>
  createTicket(app, `Docklands office network outage ${n}`, "Docklands level 4 office network outage whole floor offline");

describe("duplicate outage clustering", () => {
  it("groups similar open tickets under one shared cluster", async () => {
    const first = await outage(1);
    expect(first.body.ticket.clusterId).toBeNull();

    const second = await outage(2);
    const third = await outage(3);
    const clusterId = second.body.ticket.clusterId;

    expect(clusterId).toEqual(expect.any(String));
    expect(third.body.ticket.clusterId).toBe(clusterId);
    const [firstNow] = await db.select().from(tickets).where(eq(tickets.id, first.body.ticket.id));
    expect(firstNow.clusterId).toBe(clusterId);
  });

  it("does not cluster unrelated tickets", async () => {
    await outage(1);
    const unrelated = await createTicket(app, "Laptop battery swelling", "Trackpad lifting, case bulging");

    expect(unrelated.body.ticket.clusterId).toBeNull();
  });

  it("ignores tickets older than 24 hours", async () => {
    const old = await outage(1);
    await db
      .update(tickets)
      .set({ createdAt: sql`now() - interval '25 hours'` })
      .where(eq(tickets.id, old.body.ticket.id));

    const fresh = await outage(2);
    expect(fresh.body.ticket.clusterId).toBeNull();
  });

  it("ignores resolved tickets", async () => {
    const resolved = await outage(1);
    await db.update(tickets).set({ status: "RESOLVED" }).where(eq(tickets.id, resolved.body.ticket.id));

    const fresh = await outage(2);
    expect(fresh.body.ticket.clusterId).toBeNull();
  });
});
