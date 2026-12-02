import { pool } from "./client.js";
import { backfillTicketEmbeddings } from "../services/backfill.service.js";

const { embedded } = await backfillTicketEmbeddings();
console.log(`Embedded and clustered ${embedded} ticket(s).`);
await pool.end();
