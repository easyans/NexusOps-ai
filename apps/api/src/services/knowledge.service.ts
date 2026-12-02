import { cosineDistance, desc, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { knowledgeDocs } from "../db/schema.js";
import { embedText } from "./gemini.service.js";

export type RetrievedDoc = {
  id: string;
  sopCode: string;
  title: string;
  content: string;
  sourceType: "OFFICIAL_SOP" | "HITL_APPROVED";
  similarity: number;
};

export async function searchByEmbedding(embedding: number[], limit = 4): Promise<RetrievedDoc[]> {
  const similarity = sql<number>`1 - (${cosineDistance(knowledgeDocs.embedding, embedding)})`;
  return db
    .select({
      id: knowledgeDocs.id,
      sopCode: knowledgeDocs.sopCode,
      title: knowledgeDocs.title,
      content: knowledgeDocs.content,
      sourceType: knowledgeDocs.sourceType,
      similarity,
    })
    .from(knowledgeDocs)
    .orderBy(desc(similarity))
    .limit(limit);
}

export async function searchKnowledge(query: string, limit = 4) {
  return searchByEmbedding(await embedText(query), limit);
}
