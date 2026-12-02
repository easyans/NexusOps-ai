import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TicketStatus } from "@nexusops/shared";
import { api } from "./api";
import { useRole } from "./role";

export const keys = {
  tickets: ["tickets"] as const,
  allTickets: () => [...keys.tickets, "all"] as const,
  myTickets: (role: string) => [...keys.tickets, "mine", role] as const,
  knowledge: ["knowledge"] as const,
  search: (q: string) => ["knowledge", "search", q] as const,
};

export function useAllTickets() {
  return useQuery({ queryKey: keys.allTickets(), queryFn: () => api.listTickets(), refetchInterval: 10_000 });
}

export function useMyTickets() {
  const { role } = useRole();
  return useQuery({
    queryKey: keys.myTickets(role),
    queryFn: () => api.listTickets({ mine: true }),
    refetchInterval: 5_000,
  });
}

export function useKnowledge() {
  return useQuery({ queryKey: keys.knowledge, queryFn: api.listKnowledge, staleTime: 30_000 });
}

export function useKnowledgeSearch(q: string) {
  return useQuery({
    queryKey: keys.search(q),
    queryFn: () => api.searchKnowledge(q),
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createTicket,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tickets }),
  });
}

export function useTriageTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.triageTicket,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tickets }),
  });
}

export function useSetStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TicketStatus }) => api.setStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tickets }),
  });
}

export function useApprove() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: string }) => api.approve(id, { resolution }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.tickets });
      qc.invalidateQueries({ queryKey: keys.knowledge });
    },
  });
}
