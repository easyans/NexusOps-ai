export function timeAgo(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function splitSuggestedFix(text: string | null) {
  if (!text) return { rootCause: null, fix: "" };
  const m = text.match(/^Root cause: ([\s\S]*?)\n\n([\s\S]*)$/);
  return m ? { rootCause: m[1], fix: m[2] } : { rootCause: null, fix: text };
}
