import { db, pool } from "./client.js";
import { knowledgeDocs, tickets, users } from "./schema.js";
import { embedTexts } from "../services/gemini.service.js";
import { runbooks } from "../data/runbooks.js";
import { sampleTickets } from "../data/tickets.js";
import { backfillTicketEmbeddings } from "../services/backfill.service.js";

async function main() {
  console.log("Clearing tables...");
  await db.delete(tickets);
  await db.delete(knowledgeDocs);
  await db.delete(users);

  console.log("Seeding users...");
  await db.insert(users).values([
    { name: "Demo Employee", email: "employee@nexusops.demo", role: "EMPLOYEE", department: "Finance" },
    { name: "Demo IT Lead", email: "lead@nexusops.demo", role: "TECH_LEAD", department: "IT Service Desk" },
  ]);

  console.log(`Embedding ${runbooks.length} runbooks...`);
  const vectors = await embedTexts(runbooks.map((r) => `${r.title}\n${r.content}`));
  await db.insert(knowledgeDocs).values(
    runbooks.map((r, i) => ({
      sopCode: r.sopCode,
      title: r.title,
      content: r.content,
      embedding: vectors[i],
      sourceType: "OFFICIAL_SOP" as const,
    })),
  );

  console.log("Seeding sample tickets...");
  await db.insert(tickets).values(sampleTickets.map((t) => ({ ...t })));

  console.log("Embedding tickets and clustering duplicate outages...");
  await backfillTicketEmbeddings();

  console.log("Done.");
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
