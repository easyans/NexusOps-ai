import { getTableColumns } from "drizzle-orm";
import {
  pgTable, uuid, text, real, timestamp, jsonb, vector, index,
} from "drizzle-orm/pg-core";

export const EMBED_DIMS = 768;

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role", { enum: ["EMPLOYEE", "TECH_LEAD"] }).notNull(),
  department: text("department").notNull(),
});

export const knowledgeDocs = pgTable(
  "knowledge_docs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sopCode: text("sop_code").notNull().unique(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: EMBED_DIMS }),
    sourceType: text("source_type", { enum: ["OFFICIAL_SOP", "HITL_APPROVED"] })
      .notNull()
      .default("OFFICIAL_SOP"),
  },
  (t) => [index("knowledge_docs_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops"))],
);

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    status: text("status", { enum: ["OPEN", "IN_PROGRESS", "RESOLVED"] }).notNull().default("OPEN"),
    priority: text("priority", { enum: ["P1", "P2", "P3", "P4"] }),
    category: text("category", { enum: ["NETWORK", "CLOUD", "ACCESS", "HARDWARE"] }),
    aiSummary: text("ai_summary"),
    aiSuggestedFix: text("ai_suggested_fix"),
    aiConfidence: real("ai_confidence"),
    citedDocIds: jsonb("cited_doc_ids").$type<string[]>().notNull().default([]),
    clusterId: uuid("cluster_id"),
    embedding: vector("embedding", { dimensions: EMBED_DIMS }),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    index("tickets_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
    index("tickets_cluster_id_idx").on(t.clusterId),
  ],
);

const { embedding: _ticketEmbedding, ...publicTicketColumns } = getTableColumns(tickets);
export const ticketColumns = publicTicketColumns;
