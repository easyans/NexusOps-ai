import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { knowledgeDocs, ticketColumns, tickets } from "../db/schema.js";
import { embedText, triage } from "./gemini.service.js";
import { searchByEmbedding } from "./knowledge.service.js";
import { assignCluster } from "./cluster.service.js";

export const ticketText = (t: { title: string; description: string }) => `${t.title}\n${t.description}`;

export async function embedAndCluster(ticket: { id: string; title: string; description: string }) {
  const embedding = await embedText(ticketText(ticket));
  await db.update(tickets).set({ embedding }).where(eq(tickets.id, ticket.id));
  await assignCluster(ticket.id, embedding);
  return embedding;
}

export async function triageTicket(ticketId: string) {
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId));
  if (!ticket) return null;

  const embedding = ticket.embedding ?? (await embedAndCluster(ticket));
  const docs = await searchByEmbedding(embedding);
  const result = await triage(ticket, docs);

  const docIdByCode = new Map(docs.map((d) => [d.sopCode, d.id]));
  const citedDocIds = result.citedSopCodes.flatMap((code) => docIdByCode.get(code) ?? []);

  const [updated] = await db
    .update(tickets)
    .set({
      priority: result.priority,
      category: result.category,
      aiSummary: result.summary,
      aiSuggestedFix: `Root cause: ${result.rootCause}\n\n${result.suggestedFix}`,
      aiConfidence: result.confidenceScore,
      citedDocIds,
    })
    .where(eq(tickets.id, ticketId))
    .returning(ticketColumns);

  return { ticket: updated, triage: result, retrievedDocs: docs };
}

export async function approveResolution(ticketId: string, resolution: string) {
  const [ticket] = await db.select(ticketColumns).from(tickets).where(eq(tickets.id, ticketId));
  if (!ticket) return null;

  const sopCode = `HITL-${ticket.id.slice(0, 8)}`;
  const title = `Resolved: ${ticket.title}`;
  const content = `# ${title}\nProblem: ${ticket.description}\n\nApproved resolution:\n${resolution}`;
  const embedding = await embedText(`${title}\n${content}`);

  return db.transaction(async (tx) => {
    const [doc] = await tx
      .insert(knowledgeDocs)
      .values({ sopCode, title, content, embedding, sourceType: "HITL_APPROVED" })
      .onConflictDoUpdate({ target: knowledgeDocs.sopCode, set: { title, content, embedding } })
      .returning({ id: knowledgeDocs.id, sopCode: knowledgeDocs.sopCode, title: knowledgeDocs.title });

    const [updated] = await tx
      .update(tickets)
      .set({ status: "RESOLVED", resolvedAt: new Date() })
      .where(eq(tickets.id, ticketId))
      .returning(ticketColumns);

    return { ticket: updated, knowledgeDoc: doc };
  });
}
