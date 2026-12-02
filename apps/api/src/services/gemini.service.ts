import { GoogleGenAI } from "@google/genai";
import { Category, Priority, TriageResult } from "@nexusops/shared";
import { EMBED_DIMS } from "../db/schema.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001";
const TRIAGE_MODEL = process.env.GEMINI_TRIAGE_MODEL ?? "gemini-3.5-flash-lite";

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const res = await ai.models.embedContent({
    model: EMBED_MODEL,
    contents: texts,
    config: { outputDimensionality: EMBED_DIMS },
  });
  const out = res.embeddings?.map((e) => e.values ?? []) ?? [];
  if (out.length !== texts.length) throw new Error("Embedding count mismatch");
  return out;
}

export const embedText = async (text: string) => (await embedTexts([text]))[0];

// Must stay in sync with the TriageResult zod schema in @nexusops/shared.
const triageJsonSchema = {
  type: "object",
  properties: {
    priority: { type: "string", enum: Priority.options },
    category: { type: "string", enum: Category.options },
    confidenceScore: { type: "number", minimum: 0, maximum: 1 },
    summary: { type: "string" },
    rootCause: { type: "string" },
    suggestedFix: { type: "string" },
    citedSopCodes: { type: "array", items: { type: "string" } },
  },
  required: ["priority", "category", "confidenceScore", "summary", "rootCause", "suggestedFix", "citedSopCodes"],
};

const TRIAGE_INSTRUCTIONS = `You are an IT service desk triage assistant.
Classify the ticket and propose a fix grounded ONLY in the provided runbooks.
Priority guide: P1 = outage affecting many users, security or safety risk; P2 = single user fully blocked on critical work;
P3 = degraded service or workaround exists; P4 = routine request.
Cite the sopCode of every runbook you used. If no runbook fits, cite none, give general guidance and a low confidenceScore.
confidenceScore is 0-1 and reflects how well the runbooks match the ticket.`;

export async function triage(
  ticket: { title: string; description: string },
  docs: { sopCode: string; title: string; content: string }[],
): Promise<TriageResult> {
  const context = docs.map((d) => `[${d.sopCode}] ${d.title}\n${d.content}`).join("\n\n---\n\n");
  const res = await ai.models.generateContent({
    model: TRIAGE_MODEL,
    contents: `RUNBOOKS:\n${context || "(none)"}\n\nTICKET TITLE: ${ticket.title}\nTICKET DESCRIPTION: ${ticket.description}`,
    config: {
      systemInstruction: TRIAGE_INSTRUCTIONS,
      responseMimeType: "application/json",
      responseJsonSchema: triageJsonSchema,
      temperature: 0.2,
    },
  });
  if (!res.text) throw new Error("Gemini returned an empty triage response");
  return TriageResult.parse(JSON.parse(res.text));
}
