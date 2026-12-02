import { randomUUID } from "node:crypto";
import { and, cosineDistance, desc, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { tickets } from "../db/schema.js";

export const CLUSTER_THRESHOLD = Number(process.env.CLUSTER_SIMILARITY_THRESHOLD ?? 0.82);
export const CLUSTER_WINDOW_HOURS = 24;

/**
 * Groups a ticket with open tickets from the last 24h whose embeddings are above the
 * similarity threshold. Joins the closest existing cluster, or starts a new one.
 */
export async function assignCluster(ticketId: string, embedding: number[]): Promise<string | null> {
  const similarity = sql<number>`1 - (${cosineDistance(tickets.embedding, embedding)})`;
  const matches = await db
    .select({ id: tickets.id, clusterId: tickets.clusterId, similarity })
    .from(tickets)
    .where(
      and(
        ne(tickets.id, ticketId),
        ne(tickets.status, "RESOLVED"),
        isNotNull(tickets.embedding),
        gt(tickets.createdAt, sql`now() - make_interval(hours => ${CLUSTER_WINDOW_HOURS})`),
        gt(similarity, CLUSTER_THRESHOLD),
      ),
    )
    .orderBy(desc(similarity));

  if (!matches.length) return null;

  const clusterId = matches.find((m) => m.clusterId)?.clusterId ?? randomUUID();
  const toAssign = [ticketId, ...matches.filter((m) => !m.clusterId).map((m) => m.id)];
  await db.update(tickets).set({ clusterId }).where(inArray(tickets.id, toAssign));
  return clusterId;
}
