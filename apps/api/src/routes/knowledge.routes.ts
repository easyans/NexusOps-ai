import type { FastifyInstance } from "fastify";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { knowledgeDocs } from "../db/schema.js";
import { searchKnowledge } from "../services/knowledge.service.js";

export async function knowledgeRoutes(app: FastifyInstance) {
  app.get("/knowledge", async () =>
    db
      .select({
        id: knowledgeDocs.id,
        sopCode: knowledgeDocs.sopCode,
        title: knowledgeDocs.title,
        content: knowledgeDocs.content,
        sourceType: knowledgeDocs.sourceType,
      })
      .from(knowledgeDocs)
      .orderBy(asc(knowledgeDocs.sopCode)),
  );

  app.get("/knowledge/search", async (req) => {
    const { q, limit } = z
      .object({ q: z.string().min(2), limit: z.coerce.number().int().min(1).max(10).default(4) })
      .parse(req.query);
    return searchKnowledge(q, limit);
  });
}
