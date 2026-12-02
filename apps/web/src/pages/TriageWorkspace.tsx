import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  LuArrowRight,
  LuBot,
  LuBrainCircuit,
  LuCheck,
  LuCircleCheck,
  LuRefreshCw,
  LuSiren,
  LuSparkles,
  LuTicket,
  LuTriangleAlert,
} from "react-icons/lu";
import type { Category, Priority, TicketStatus } from "@nexusops/shared";
import type { KnowledgeDoc, Ticket } from "../lib/api";
import { splitSuggestedFix, timeAgo } from "../lib/format";
import { useAllTickets, useApprove, useKnowledge, useSetStatus, useTriageTicket } from "../lib/queries";
import {
  CategoryTag,
  ClusterBadge,
  ConfidenceBadge,
  PriorityTag,
  SourceBadge,
  StatusPill,
  confidenceTone,
  cx,
} from "../components/Badges";
import { RunbookDrawer } from "../components/RunbookDrawer";
import { Spinner } from "../components/Spinner";

const PRIORITY_RANK: Record<Priority, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };

export function TriageWorkspace() {
  const { data: tickets = [], isLoading, isError, error } = useAllTickets();
  const { data: docs = [] } = useKnowledge();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerDoc, setDrawerDoc] = useState<KnowledgeDoc | null>(null);

  const docsById = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const clusters = useMemo(() => {
    const map = new Map<string, Ticket[]>();
    for (const t of tickets) if (t.clusterId) map.set(t.clusterId, [...(map.get(t.clusterId) ?? []), t]);
    return map;
  }, [tickets]);
  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  if (isError) return <p className="p-10 text-center text-red-600">Could not load tickets: {error.message}</p>;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 sm:px-6 md:h-[calc(100vh-3.5rem)]">
      <KpiStrip tickets={tickets} loading={isLoading} />
      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)]">
        <TicketQueue
          tickets={tickets}
          clusters={clusters}
          loading={isLoading}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        {selected ? (
          <CopilotPanel
            key={selected.id}
            ticket={selected}
            clusterTickets={(selected.clusterId && clusters.get(selected.clusterId)) || []}
            docsById={docsById}
            onOpenDoc={setDrawerDoc}
            onSelectTicket={setSelectedId}
          />
        ) : (
          <EmptyPanel />
        )}
      </div>
      <RunbookDrawer doc={drawerDoc} onClose={() => setDrawerDoc(null)} />
    </div>
  );
}

function KpiStrip({ tickets, loading }: { tickets: Ticket[]; loading: boolean }) {
  const openP1 = tickets.filter((t) => t.priority === "P1" && t.status !== "RESOLVED").length;
  const open = tickets.filter((t) => t.status !== "RESOLVED").length;
  const triaged = tickets.filter((t) => t.aiConfidence != null);
  const avg = triaged.length ? triaged.reduce((s, t) => s + (t.aiConfidence ?? 0), 0) / triaged.length : null;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Kpi
        label="Open P1s"
        value={loading ? "–" : String(openP1)}
        hint={openP1 ? "Critical incidents need attention" : "No critical incidents"}
        accent={openP1 ? "text-red-600" : "text-slate-900"}
        icon={LuSiren}
        iconCls="bg-red-50 text-red-600"
      />
      <Kpi
        label="Total Tickets"
        value={loading ? "–" : String(tickets.length)}
        hint={`${open} active · ${tickets.length - open} resolved`}
        icon={LuTicket}
        iconCls="bg-indigo-50 text-indigo-600"
      />
      <Kpi
        label="Avg AI Confidence"
        value={avg == null ? "–" : `${Math.round(avg * 100)}%`}
        hint={`${triaged.length} of ${tickets.length} tickets triaged`}
        accent={avg == null ? "text-slate-400" : confidenceTone(avg).text}
        icon={LuBrainCircuit}
        iconCls="bg-emerald-50 text-emerald-600"
        bar={avg}
      />
    </section>
  );
}

function Kpi(props: {
  label: string;
  value: string;
  hint: string;
  icon: IconType;
  iconCls: string;
  accent?: string;
  bar?: number | null;
}) {
  const Icon = props.icon;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{props.label}</p>
        <span className={cx("flex h-8 w-8 items-center justify-center rounded-lg", props.iconCls)}>
          <Icon aria-hidden className="h-4 w-4" />
        </span>
      </div>
      <p className={cx("mt-1 text-3xl font-bold tabular-nums", props.accent ?? "text-slate-900")}>{props.value}</p>
      {props.bar != null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={cx("h-full rounded-full", confidenceTone(props.bar).bar)} style={{ width: `${props.bar * 100}%` }} />
        </div>
      )}
      <p className="mt-1 text-xs text-slate-500">{props.hint}</p>
    </div>
  );
}

type StatusFilter = "ACTIVE" | "ALL" | TicketStatus;
type PriorityFilter = "ALL" | "UNTRIAGED" | Priority;

const selectCls =
  "rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500";

function TicketQueue(props: {
  tickets: Ticket[];
  clusters: Map<string, Ticket[]>;
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [status, setStatus] = useState<StatusFilter>("ACTIVE");
  const [priority, setPriority] = useState<PriorityFilter>("ALL");
  const [category, setCategory] = useState<"ALL" | Category>("ALL");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return props.tickets
      .filter((t) => (status === "ALL" ? true : status === "ACTIVE" ? t.status !== "RESOLVED" : t.status === status))
      .filter((t) => (priority === "ALL" ? true : priority === "UNTRIAGED" ? !t.priority : t.priority === priority))
      .filter((t) => category === "ALL" || t.category === category)
      .filter((t) => !q || `${t.title} ${t.description}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const pa = a.priority ? PRIORITY_RANK[a.priority] : 4;
        const pb = b.priority ? PRIORITY_RANK[b.priority] : 4;
        return pa - pb || b.createdAt.localeCompare(a.createdAt);
      });
  }, [props.tickets, status, priority, category, search]);

  const untriaged = props.tickets.filter((t) => t.aiConfidence == null && t.status !== "RESOLVED");

  const { selectedId, onSelect } = props;
  useEffect(() => {
    if (!selectedId && filtered[0]) onSelect(filtered[0].id);
  }, [selectedId, filtered, onSelect]);

  return (
    <section className="flex max-h-[60vh] min-h-0 flex-col rounded-xl border border-slate-200 bg-white shadow-sm md:max-h-none">
      <header className="space-y-2 border-b border-slate-100 p-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Ticket queue <span className="font-normal text-slate-400">({filtered.length})</span>
          </h2>
          <BulkTriageButton tickets={untriaged} />
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tickets…"
          className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="grid grid-cols-3 gap-2">
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className={selectCls}>
            <option value="ACTIVE">Active</option>
            <option value="ALL">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as PriorityFilter)} className={selectCls}>
            <option value="ALL">All priorities</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
            <option value="P4">P4</option>
            <option value="UNTRIAGED">Untriaged</option>
          </select>
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value as "ALL" | Category)} className={selectCls}>
            <option value="ALL">All categories</option>
            <option value="NETWORK">Network</option>
            <option value="CLOUD">Cloud</option>
            <option value="ACCESS">Access</option>
            <option value="HARDWARE">Hardware</option>
          </select>
        </div>
      </header>

      <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
        {props.loading && <li className="p-6 text-center text-sm text-slate-400">Loading…</li>}
        {!props.loading && filtered.length === 0 && (
          <li className="p-6 text-center text-sm text-slate-400">No tickets match these filters.</li>
        )}
        {filtered.map((t) => (
          <li key={t.id}>
            <button
              onClick={() => props.onSelect(t.id)}
              className={cx(
                "w-full border-l-[3px] px-3 py-3 text-left transition outline-none focus-visible:bg-indigo-50",
                t.id === props.selectedId ? "border-indigo-500 bg-indigo-50/60" : "border-transparent hover:bg-slate-50",
              )}
            >
              {t.clusterId && (
                <div className="mb-1.5">
                  <ClusterBadge size={props.clusters.get(t.clusterId)?.length ?? 0} compact />
                </div>
              )}
              <div className="flex items-center gap-2">
                <PriorityTag priority={t.priority} />
                <span className="truncate text-sm font-medium text-slate-900">{t.title}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <StatusPill status={t.status} />
                <CategoryTag category={t.category} />
                <span className="ml-auto flex items-center gap-2">
                  <ConfidenceBadge score={t.aiConfidence} />
                  <span className="text-[11px] text-slate-400">{timeAgo(t.createdAt)}</span>
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BulkTriageButton({ tickets }: { tickets: Ticket[] }) {
  const triage = useTriageTicket();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  if (!tickets.length && !progress) return null;

  const run = async () => {
    setProgress({ done: 0, total: tickets.length });
    for (const [i, t] of tickets.entries()) {
      await triage.mutateAsync(t.id).catch(() => undefined);
      setProgress({ done: i + 1, total: tickets.length });
    }
    setProgress(null);
  };

  return (
    <button
      onClick={run}
      disabled={!!progress}
      className="flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-70"
    >
      {progress ? (
        <>
          <Spinner className="h-3 w-3" /> Triaging {progress.done}/{progress.total}
        </>
      ) : (
        <>
          <LuSparkles aria-hidden className="h-3.5 w-3.5" /> Triage {tickets.length} untriaged
        </>
      )}
    </button>
  );
}

function EmptyPanel() {
  return (
    <section className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/50">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
          <LuBot aria-hidden className="h-7 w-7" />
        </span>
        <p className="mt-3 font-medium text-slate-700">AI Copilot</p>
        <p className="text-sm text-slate-500">Select a ticket from the queue to review its AI triage.</p>
      </div>
    </section>
  );
}

function CopilotPanel(props: {
  ticket: Ticket;
  clusterTickets: Ticket[];
  docsById: Map<string, KnowledgeDoc>;
  onOpenDoc: (d: KnowledgeDoc) => void;
  onSelectTicket: (id: string) => void;
}) {
  const { ticket } = props;
  const triage = useTriageTicket();
  const setStatus = useSetStatus();
  const triaged = ticket.aiConfidence != null;
  const { rootCause, fix } = splitSuggestedFix(ticket.aiSuggestedFix);
  const citedDocs = ticket.citedDocIds.flatMap((id) => props.docsById.get(id) ?? []);
  const learnedDoc = [...props.docsById.values()].find((d) => d.sopCode === `HITL-${ticket.id.slice(0, 8)}`);

  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-slate-400">#{ticket.id.slice(0, 8)} · opened {timeAgo(ticket.createdAt)}</p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{ticket.title}</h2>
          </div>
          <select
            aria-label="Ticket status"
            value={ticket.status}
            disabled={setStatus.isPending}
            onChange={(e) => setStatus.mutate({ id: ticket.id, status: e.target.value as TicketStatus })}
            className={selectCls}
          >
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
        <p className="mt-2 text-sm text-slate-600">{ticket.description}</p>
        {props.clusterTickets.length >= 2 && (
          <ClusterSection current={ticket} tickets={props.clusterTickets} onSelect={props.onSelectTicket} />
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <LuSparkles aria-hidden className="h-4 w-4 text-indigo-500" />
            AI Copilot
          </span>
          <span className="text-xs text-slate-400">Gemini + runbook retrieval</span>
        </div>

        {triage.isPending ? (
          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 text-sm text-indigo-700">
            <Spinner /> Searching runbooks and asking Gemini to triage this ticket…
          </div>
        ) : !triaged ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
            <p className="font-medium text-amber-900">This ticket has no AI triage yet</p>
            <p className="mt-1 text-sm text-amber-800">
              Triage may have failed when the ticket was created, or it pre-dates the AI pipeline.
            </p>
            {triage.isError && <p className="mt-2 text-sm text-red-700">Last attempt failed: {triage.error.message}</p>}
            <button
              onClick={() => triage.mutate(ticket.id)}
              className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-500"
            >
              <LuRefreshCw aria-hidden className="h-4 w-4" />
              Re-run AI Triage
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ConfidenceBadge score={ticket.aiConfidence} size="lg" />
              <PriorityTag priority={ticket.priority} />
              <CategoryTag category={ticket.category} />
            </div>
            {ticket.aiConfidence! < 0.7 && (
              <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                <LuTriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                Low confidence — the runbooks may not cover this issue. Review the suggestion carefully.
              </p>
            )}

            <Field label="Summary">{ticket.aiSummary}</Field>
            {rootCause && <Field label="Likely root cause">{rootCause}</Field>}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Cited runbooks</p>
              {citedDocs.length ? (
                <div className="flex flex-wrap gap-2">
                  {citedDocs.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => props.onOpenDoc(d)}
                      className="group flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm shadow-sm transition hover:border-indigo-300 hover:shadow"
                    >
                      <span className="font-mono text-xs font-semibold text-indigo-600">{d.sopCode}</span>
                      <span className="max-w-[16rem] truncate text-slate-700">{d.title}</span>
                      <span className="flex items-center gap-0.5 text-xs text-slate-400 group-hover:text-indigo-500">
                        View <LuArrowRight aria-hidden className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No runbook matched this ticket.</p>
              )}
            </div>

            <ResolutionEditor
              key={`${ticket.id}:${ticket.aiSuggestedFix}`}
              ticket={ticket}
              initialFix={fix}
              learnedDoc={learnedDoc}
              onOpenDoc={props.onOpenDoc}
              onRerun={() => triage.mutate(ticket.id)}
            />
          </>
        )}
      </div>
    </section>
  );
}

function ClusterSection(props: { current: Ticket; tickets: Ticket[]; onSelect: (id: string) => void }) {
  const others = props.tickets.filter((t) => t.id !== props.current.id);
  return (
    <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50/50 p-3">
      <ClusterBadge size={props.tickets.length} />
      <p className="mt-2 text-xs text-rose-900/80">
        Similar reports were opened in the last 24 hours. Treat these as one incident and resolve the root cause once.
      </p>
      <ul className="mt-2 space-y-1">
        {others.map((t) => (
          <li key={t.id}>
            <button
              onClick={() => props.onSelect(t.id)}
              className="flex w-full items-center gap-2 rounded-md bg-white px-2 py-1.5 text-left text-sm ring-1 ring-rose-100 hover:ring-rose-300"
            >
              <PriorityTag priority={t.priority} />
              <span className="min-w-0 flex-1 truncate text-slate-800">{t.title}</span>
              <StatusPill status={t.status} />
              <span className="text-[11px] text-slate-400">{timeAgo(t.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm leading-relaxed text-slate-800">{children}</p>
    </div>
  );
}

function ResolutionEditor(props: {
  ticket: Ticket;
  initialFix: string;
  learnedDoc?: KnowledgeDoc;
  onOpenDoc: (d: KnowledgeDoc) => void;
  onRerun: () => void;
}) {
  const [text, setText] = useState(props.initialFix);
  const approve = useApprove();
  const resolved = props.ticket.status === "RESOLVED";
  const savedDoc = props.learnedDoc;
  const tooShort = text.trim().length < 10;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor="resolution" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Suggested resolution
        </label>
        {text !== props.initialFix && (
          <button onClick={() => setText(props.initialFix)} className="text-xs text-slate-500 hover:text-slate-700">
            Reset to AI suggestion
          </button>
        )}
      </div>
      <textarea
        id="resolution"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
      />
      <p className="mt-1 text-xs text-slate-500">
        Edit the fix to match what actually worked. Approving resolves the ticket and teaches the AI for future tickets.
      </p>

      {approve.isError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{approve.error.message}</p>}

      {savedDoc && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <LuCircleCheck aria-hidden className="h-4 w-4 shrink-0" />
          <span>Saved to knowledge base as</span>
          <button onClick={() => props.onOpenDoc(savedDoc)} className="font-mono font-semibold underline">
            {savedDoc.sopCode}
          </button>
          <SourceBadge sourceType={savedDoc.sourceType} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => approve.mutate({ id: props.ticket.id, resolution: text.trim() })}
          disabled={tooShort || approve.isPending}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {approve.isPending ? <Spinner /> : <LuCheck aria-hidden className="h-4 w-4" />}
          {resolved && savedDoc ? "Update Knowledge Base Entry" : "Approve & Save to Knowledge Base"}
        </button>
        <button
          onClick={props.onRerun}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <LuRefreshCw aria-hidden className="h-4 w-4" />
          Re-run AI Triage
        </button>
      </div>
    </div>
  );
}
