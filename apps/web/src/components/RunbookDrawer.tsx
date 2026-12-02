import { useEffect } from "react";
import { LuX } from "react-icons/lu";
import type { KnowledgeDoc } from "../lib/api";
import { SourceBadge } from "./Badges";

export function RunbookDrawer({ doc, onClose }: { doc: KnowledgeDoc | null; onClose: () => void }) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px]" onClick={onClose} />
      <aside
        role="dialog"
        aria-label={doc.title}
        className="animate-slide-in relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-indigo-600">{doc.sopCode}</span>
              <SourceBadge sourceType={doc.sourceType} />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">{doc.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <LuX aria-hidden className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <RunbookContent content={doc.content} />
        </div>
      </aside>
    </div>
  );
}

function RunbookContent({ content }: { content: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700">
      {content.split("\n").map((line, i) => {
        if (line.startsWith("# ")) return <h3 key={i} className="text-base font-semibold text-slate-900">{line.slice(2)}</h3>;
        const step = line.match(/^(\d+)\.\s+(.*)$/);
        if (step) {
          return (
            <div key={i} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                {step[1]}
              </span>
              <span className="pt-0.5">{step[2]}</span>
            </div>
          );
        }
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="whitespace-pre-wrap">{line}</p>;
      })}
    </div>
  );
}
