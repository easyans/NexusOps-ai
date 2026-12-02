import { z } from "zod";

export const Role = z.enum(["EMPLOYEE", "TECH_LEAD"]);
export const TicketStatus = z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]);
export const Priority = z.enum(["P1", "P2", "P3", "P4"]);
export const Category = z.enum(["NETWORK", "CLOUD", "ACCESS", "HARDWARE"]);
export const SourceType = z.enum(["OFFICIAL_SOP", "HITL_APPROVED"]);

export const CreateTicketInput = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(10).max(5000),
});

// What Gemini must return (used as the structured-output schema too)
export const TriageResult = z.object({
  priority: Priority,
  category: Category,
  confidenceScore: z.number().min(0).max(1),
  summary: z.string(),
  rootCause: z.string(),
  suggestedFix: z.string(),
  citedSopCodes: z.array(z.string()),
});

export const Ticket = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  status: TicketStatus,
  priority: Priority.nullable(),
  category: Category.nullable(),
  aiSummary: z.string().nullable(),
  aiSuggestedFix: z.string().nullable(),
  aiConfidence: z.number().nullable(),
  citedDocIds: z.array(z.string()),
  clusterId: z.string().uuid().nullable(),
  createdAt: z.string(),
  resolvedAt: z.string().nullable(),
});

export const ApproveTicketInput = z.object({
  resolution: z.string().min(10),
});

export type Role = z.infer<typeof Role>;
export type TicketStatus = z.infer<typeof TicketStatus>;
export type Priority = z.infer<typeof Priority>;
export type Category = z.infer<typeof Category>;
export type TriageResult = z.infer<typeof TriageResult>;
export type Ticket = z.infer<typeof Ticket>;
export type CreateTicketInput = z.infer<typeof CreateTicketInput>;
export type ApproveTicketInput = z.infer<typeof ApproveTicketInput>;
