import { useEffect, useMemo, useState } from "react";
import { LuSearch } from "react-icons/lu";
import type { KnowledgeDoc } from "../lib/api";
import { useKnowledge, useKnowledgeSearch } from "../lib/queries";
import { SourceBadge, cx } from "../components/Badges";
import { RunbookDrawer } from "../components/RunbookDrawer";
import { Spinner } from "../components/Spinner";

type SourceFilter = "ALL" | KnowledgeDoc["sourceType"];

const EXAMPLE_QUERIES = ["wifi keeps dropping", "can't log in after password reset", "need access to cloud project"];

export function KnowledgeExplorer() {
  const { data: docs = [], isLoading } = useKnowledge();
  const [filter, setFilter] = useState<SourceFilter>("ALL");
  const [drawerDoc, setDrawerDoc] = useState<KnowledgeDoc | null>(null);

  const counts = useMemo(
    () => ({
      ALL: docs.length,
      OFFICIAL_SOP: docs.filter((d) => d.sourceType === "OFFICIAL_SOP").length,
      HITL_APPROVED: docs.filter((d) => d.sourceType === "HITL_APPROVED").length,
    }),
    [docs],
  );
  const visible = docs.filter((d) => filter === "ALL" || d.sourceType === filter);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Knowledge Base</h1>
        <p className="mt-1 text-sm text-slate-500">
          Official SOP runbooks plus fixes learned from tech-lead approvals. Everything here is retrieved by the AI during triage.
        </p>
      </div>

      <SemanticSearch onOpenDoc={setDrawerDoc} />

      <section>
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["ALL", "All entries"],
              ["OFFICIAL_SOP", "Official SOPs"],
              ["HITL_APPROVED", "Learned fixes"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cx(
                "rounded-full px-3 py-1.5 text-sm font-medium transition",
                filter === key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {label} <span className="ml-1 opacity-60">{counts[key]}</span>
            </button>
          ))}
        </div>

        {isLoading && <p className="py-10 text-center text-sm text-slate-400">Loading…</p>}
        {!isLoading && filter === "HITL_APPROVED" && visible.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-medium text-slate-700">No learned fixes yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Approve a resolution in the Triage Workspace and it will appear here as a searchable entry.
            </p>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((d) => (
            <button
              key={d.id}
              onClick={() => setDrawerDoc(d)}
              className={cx(
                "rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
                d.sourceType === "HITL_APPROVED" ? "border-fuchsia-200" : "border-slate-200",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-indigo-600">{d.sopCode}</span>
                <SourceBadge sourceType={d.sourceType} />
              </div>
              <p className="mt-2 font-medium text-slate-900">{d.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{preview(d.content)}</p>
            </button>
          ))}
        </div>
      </section>

      <RunbookDrawer doc={drawerDoc} onClose={() => setDrawerDoc(null)} />
    </div>
  );
}

function SemanticSearch({ onOpenDoc }: { onOpenDoc: (d: KnowledgeDoc) => void }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const search = useKnowledgeSearch(query);

  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 400);
    return () => clearTimeout(t);
  }, [input]);

  return (
    <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-5 shadow-sm">
      <label htmlFor="semantic-search" className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
        <LuSearch aria-hidden className="h-4 w-4 text-indigo-600" />
        Test semantic search
      </label>
      <p className="text-xs text-slate-500">
        Describe a problem in plain language. Results are ranked by vector similarity, exactly as the triage AI sees them.
      </p>
      <div className="relative mt-3">
        <input
          id="semantic-search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. my laptop is getting really hot and the case is bulging"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
        {search.isFetching && <Spinner className="absolute right-3 top-3 h-4 w-4 text-indigo-500" />}
      </div>
      {!query && (
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => setInput(q)}
              className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200 hover:ring-indigo-300"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {search.isError && <p className="mt-3 text-sm text-red-600">{search.error.message}</p>}
      {search.data && (
        <ol className="mt-4 space-y-2">
          {search.data.map((hit, i) => (
              <li key={hit.id}>
                <button
                  onClick={() => onOpenDoc(hit)}
                  className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left hover:border-indigo-300"
                >
                  <span className="w-5 text-center text-xs font-semibold text-slate-400">{i + 1}</span>
                  <span className="w-24 shrink-0 font-mono text-xs font-semibold text-indigo-600">{hit.sopCode}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{hit.title}</span>
                  <SourceBadge sourceType={hit.sourceType} />
                  <span className="flex w-28 shrink-0 items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(0, hit.similarity) * 100}%` }} />
                    </span>
                    <span className="w-9 text-right text-xs tabular-nums text-slate-600">{(hit.similarity * 100).toFixed(0)}%</span>
                  </span>
                </button>
              </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function preview(content: string) {
  return content
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("# "))
    .map((l) => l.replace(/^\d+\.\s+/, ""))
    .join(" · ");
}
