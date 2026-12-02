import { asc, eq, isNull } from "drizzle-orm";
import { db } from "../db/client.js";
import { tickets } from "../db/schema.js";
import { embedTexts } from "./gemini.service.js";
import { assignCluster } from "./cluster.service.js";
import { ticketText } from "./ticket.service.js";

/** Embeds tickets that have no embedding yet (oldest first) and assigns outage clusters. */
export async function backfillTicketEmbeddings() {
  const pending = await db
    .select({ id: tickets.id, title: tickets.title, description: tickets.description, status: tickets.status })
    .from(tickets)
    .where(isNull(tickets.embedding))
    .orderBy(asc(tickets.createdAt));
  if (!pending.length) return { embedded: 0 };

  const vectors = await embedTexts(pending.map(ticketText));
  for (const [i, t] of pending.entries()) {
    await db.update(tickets).set({ embedding: vectors[i] }).where(eq(tickets.id, t.id));
  }
  for (const [i, t] of pending.entries()) {
    if (t.status !== "RESOLVED") await assignCluster(t.id, vectors[i]);
  }
  return { embedded: pending.length };
}
