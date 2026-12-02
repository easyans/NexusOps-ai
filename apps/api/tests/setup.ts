import { afterAll, vi } from "vitest";

vi.mock("../src/services/gemini.service.js", async () => {
  const fake = await import("./fake-gemini.js");
  return {
    embedTexts: async (texts: string[]) => texts.map(fake.fakeEmbed),
    embedText: async (text: string) => fake.fakeEmbed(text),
    triage: async (ticket: { title: string; description: string }, docs: { sopCode: string }[]) =>
      fake.fakeTriage(ticket, docs),
  };
});

afterAll(async () => {
  const { pool } = await import("../src/db/client.js");
  await pool.end();
});
