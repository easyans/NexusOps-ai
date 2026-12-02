import { useState, type FormEvent } from "react";
import { LuCheck, LuCircleCheck, LuTicket, LuX } from "react-icons/lu";
import type { TicketStatus } from "@nexusops/shared";
import type { Ticket, TriageResponse } from "../lib/api";
import { timeAgo } from "../lib/format";
import { useCreateTicket, useMyTickets } from "../lib/queries";
import { CategoryTag, PriorityTag, StatusPill, cx } from "../components/Badges";
import { Spinner } from "../components/Spinner";

const TITLE_MIN = 5;
const DESC_MIN = 10;

export function EmployeePortal() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <SubmitTicketCard />
      <MyTicketsCard />
    </div>
  );
}

function SubmitTicketCard() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<TriageResponse | null>(null);
  const create = useCreateTicket();

  const valid = title.trim().length >= TITLE_MIN && description.trim().length >= DESC_MIN;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    create.mutate(
      { title: title.trim(), description: description.trim() },
      {
        onSuccess: (res) => {
          setResult(res);
          setTitle("");
          setDescription("");
        },
      },
    );
  };

  return (
    <section className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">Report an IT issue</h1>
      <p className="mt-1 text-sm text-slate-500">
        Describe what's wrong. Our AI triages it instantly against IT runbooks and routes it to the right team.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-700">Title</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="e.g. VPN disconnects every few minutes"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="description" className="block text-sm font-medium text-slate-700">Description</label>
            <span className={cx("text-xs", description.length > 4800 ? "text-amber-600" : "text-slate-400")}>
              {description.length}/5000
            </span>
          </div>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={5000}
            rows={6}
            placeholder="What happened, when it started, what you've already tried, and how many people are affected."
            className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {create.isError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{create.error.message}</p>
        )}

        <button
          type="submit"
          disabled={!valid || create.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {create.isPending ? (
            <>
              <Spinner /> Submitting & running AI triage…
            </>
          ) : (
            "Submit ticket"
          )}
        </button>
        {!valid && (title || description) && (
          <p className="text-xs text-slate-400">
            Title needs at least {TITLE_MIN} characters and description at least {DESC_MIN}.
          </p>
        )}
      </form>

      {result && <SubmissionResult result={result} onDismiss={() => setResult(null)} />}
    </section>
  );
}

function SubmissionResult({ result, onDismiss }: { result: TriageResponse; onDismiss: () => void }) {
  const { ticket, triage } = result;
  return (
    <div
      className={cx(
        "mt-6 rounded-xl border p-4 text-sm",
        triage ? "border-emerald-200 bg-emerald-50/60" : "border-amber-200 bg-amber-50/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 font-semibold text-slate-900">
          <LuCircleCheck aria-hidden className={cx("h-4 w-4", triage ? "text-emerald-600" : "text-amber-600")} />
          {triage ? "Ticket submitted and triaged" : "Ticket submitted"}
        </p>
        <button onClick={onDismiss} className="text-slate-400 hover:text-slate-600" aria-label="Dismiss">
          <LuX aria-hidden className="h-4 w-4" />
        </button>
      </div>
      {triage ? (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <PriorityTag priority={triage.priority} />
            <CategoryTag category={triage.category} />
          </div>
          <p className="mt-2 text-slate-700">{triage.summary}</p>
        </>
      ) : (
        <p className="mt-1 text-slate-700">
          AI triage is temporarily unavailable — a tech lead will review "{ticket.title}" manually.
        </p>
      )}
    </div>
  );
}

function MyTicketsCard() {
  const { data, isLoading, isError, error, isFetching } = useMyTickets();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">My tickets</h2>
          <p className="text-xs text-slate-500">Status updates appear automatically.</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
          <span className="relative flex h-2 w-2">
            <span className={cx("absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75", isFetching && "animate-ping")} />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live
        </span>
      </header>

      {isLoading && <p className="px-6 py-10 text-center text-sm text-slate-400">Loading…</p>}
      {isError && <p className="px-6 py-10 text-center text-sm text-red-600">{error.message}</p>}
      {data?.length === 0 && (
        <div className="px-6 py-14 text-center">
          <LuTicket aria-hidden className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">No tickets yet</p>
          <p className="text-sm text-slate-500">Submit your first issue using the form.</p>
        </div>
      )}
      <ul className="divide-y divide-slate-100">
        {data?.map((t) => <MyTicketRow key={t.id} ticket={t} />)}
      </ul>
    </section>
  );
}

function MyTicketRow({ ticket }: { ticket: Ticket }) {
  return (
    <li className="px-6 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{ticket.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Submitted {timeAgo(ticket.createdAt)}
            {ticket.resolvedAt && ` · resolved ${timeAgo(ticket.resolvedAt)}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <PriorityTag priority={ticket.priority} />
          <StatusPill status={ticket.status} />
        </div>
      </div>
      <StatusStepper status={ticket.status} />
      {ticket.aiSummary && <p className="mt-3 text-sm text-slate-600">{ticket.aiSummary}</p>}
    </li>
  );
}

const STEPS: { status: TicketStatus; label: string }[] = [
  { status: "OPEN", label: "Received" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "RESOLVED", label: "Resolved" },
];

function StatusStepper({ status }: { status: TicketStatus }) {
  const current = STEPS.findIndex((s) => s.status === status);
  return (
    <ol className="mt-3 flex items-center gap-2">
      {STEPS.map((s, i) => (
        <li key={s.status} className="flex flex-1 items-center gap-2">
          <span
            className={cx(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
              i < current && "bg-indigo-600 text-white",
              i === current && (status === "RESOLVED" ? "bg-emerald-500 text-white" : "bg-indigo-600 text-white ring-4 ring-indigo-100"),
              i > current && "bg-slate-100 text-slate-400",
            )}
          >
            {i < current || status === "RESOLVED" ? <LuCheck aria-hidden className="h-3 w-3" strokeWidth={3} /> : i + 1}
          </span>
          <span className={cx("text-xs", i <= current ? "font-medium text-slate-700" : "text-slate-400")}>{s.label}</span>
          {i < STEPS.length - 1 && (
            <span className={cx("h-0.5 flex-1 rounded", i < current ? "bg-indigo-600" : "bg-slate-200")} />
          )}
        </li>
      ))}
    </ol>
  );
}