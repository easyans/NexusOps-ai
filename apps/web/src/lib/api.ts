import type {
  ApproveTicketInput,
  CreateTicketInput,
  Ticket as SharedTicket,
  TicketStatus,
  TriageResult,
} from "@nexusops/shared";

export type Ticket = SharedTicket & { createdBy: string | null };

export type KnowledgeDoc = {
  id: string;
  sopCode: string;
  title: string;
  content: string;
  sourceType: "OFFICIAL_SOP" | "HITL_APPROVED";
};

export type SearchHit = KnowledgeDoc & { similarity: number };

export type TriageResponse = {
  ticket: Ticket;
  triage: TriageResult | null;
  triageError?: string;
};

export type ApproveResponse = {
  ticket: Ticket;
  knowledgeDoc: { id: string; sopCode: string; title: string };
};

const BASE = import.meta.env.VITE_API_URL ?? "/api";

let activeEmail: string | null = null;
export const setActiveEmail = (email: string) => {
  activeEmail = email;
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (activeEmail) headers.set("x-user-email", activeEmail);
  if (init.body) headers.set("content-type", "application/json");

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const issue = body?.issues?.[0];
    const msg = issue ? `${issue.path?.join(".")}: ${issue.message}` : body?.error;
    throw new ApiError(res.status, msg ?? `Request failed (${res.status})`);
  }
  return body as T;
}

export const api = {
  listTickets: (opts: { mine?: boolean; status?: TicketStatus } = {}) => {
    const q = new URLSearchParams();
    if (opts.mine) q.set("mine", "true");
    if (opts.status) q.set("status", opts.status);
    return request<Ticket[]>(`/tickets?${q}`);
  },
  createTicket: (input: CreateTicketInput) =>
    request<TriageResponse>("/tickets", { method: "POST", body: JSON.stringify(input) }),
  triageTicket: (id: string) => request<TriageResponse>(`/tickets/${id}/triage`, { method: "POST" }),
  setStatus: (id: string, status: TicketStatus) =>
    request<Ticket>(`/tickets/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  approve: (id: string, input: ApproveTicketInput) =>
    request<ApproveResponse>(`/tickets/${id}/approve`, { method: "POST", body: JSON.stringify(input) }),
  listKnowledge: () => request<KnowledgeDoc[]>("/knowledge"),
  searchKnowledge: (q: string, limit = 5) =>
    request<SearchHit[]>(`/knowledge/search?${new URLSearchParams({ q, limit: String(limit) })}`),
};
