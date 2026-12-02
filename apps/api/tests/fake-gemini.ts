import type { TriageResult } from "@nexusops/shared";
import { EMBED_DIMS } from "../src/db/schema.js";

/** Deterministic bag-of-words embedding: texts sharing words get high cosine similarity. */
export function fakeEmbed(text: string): number[] {
  const vec = new Array<number>(EMBED_DIMS).fill(0);
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    let h = 0;
    for (const ch of word) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    vec[h % EMBED_DIMS] += 1;
  }
  const norm = Math.hypot(...vec) || 1;
  return vec.map((v) => v / norm);
}

export const FAIL_TRIAGE_MARKER = "[fail-triage]";

export function fakeTriage(
  ticket: { title: string; description: string },
  docs: { sopCode: string }[],
): TriageResult {
  if (ticket.title.includes(FAIL_TRIAGE_MARKER)) throw new Error("simulated Gemini outage");
  return {
    priority: "P2",
    category: "NETWORK",
    confidenceScore: 0.9,
    summary: `Summary of ${ticket.title}`,
    rootCause: "Simulated root cause",
    suggestedFix: "Simulated fix steps",
    citedSopCodes: docs.slice(0, 1).map((d) => d.sopCode),
  };
}
