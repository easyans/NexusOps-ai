import type { FastifyInstance, FastifyRequest } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ApproveTicketInput, CreateTicketInput, TicketStatus } from "@nexusops/shared";
import { db } from "../db/client.js";
import { ticketColumns, tickets, users } from "../db/schema.js";
import { approveResolution, triageTicket } from "../services/ticket.service.js";

const IdParams = z.object({ id: z.string().uuid() });

async function currentUser(req: FastifyRequest) {
  const email = req.headers["x-user-email"];
  if (typeof email !== "string") return null;
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user ?? null;
}

export async function ticketRoutes(app: FastifyInstance) {
  app.get("/users", async () => db.select().from(users));

  app.get("/tickets", async (req) => {
    const { status, mine } = z
      .object({ status: TicketStatus.optional(), mine: z.enum(["true", "false"]).optional() })
      .parse(req.query);
    const user = mine === "true" ? await currentUser(req) : null;
    if (mine === "true" && !user) return [];
    return db
      .select(ticketColumns)
      .from(tickets)
      .where(
        and(
          status ? eq(tickets.status, status) : undefined,
          user ? eq(tickets.createdBy, user.id) : undefined,
        ),
      )
      .orderBy(desc(tickets.createdAt));
  });

  app.get("/tickets/:id", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const [ticket] = await db.select(ticketColumns).from(tickets).where(eq(tickets.id, id));
    return ticket ?? reply.code(404).send({ error: "Ticket not found" });
  });

  app.post("/tickets", async (req, reply) => {
    const input = CreateTicketInput.parse(req.body);
    const user = await currentUser(req);
    const [ticket] = await db
      .insert(tickets)
      .values({ ...input, createdBy: user?.id })
      .returning(ticketColumns);

    try {
      const triaged = await triageTicket(ticket.id);
      return reply.code(201).send(triaged);
    } catch (err) {
      req.log.error({ err }, "triage failed; ticket saved without AI fields");
      const [latest] = await db.select(ticketColumns).from(tickets).where(eq(tickets.id, ticket.id));
      return reply.code(201).send({ ticket: latest, triage: null, triageError: "AI triage failed; retry later" });
    }
  });

  app.post("/tickets/:id/triage", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const result = await triageTicket(id);
    return result ?? reply.code(404).send({ error: "Ticket not found" });
  });

  app.patch("/tickets/:id/status", async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const { status } = z.object({ status: TicketStatus }).parse(req.body);
    const [ticket] = await db
      .update(tickets)
      .set({ status, resolvedAt: status === "RESOLVED" ? new Date() : null })
      .where(eq(tickets.id, id))
      .returning(ticketColumns);
    return ticket ?? reply.code(404).send({ error: "Ticket not found" });
  });

  app.post("/tickets/:id/approve", async (req, reply) => {
    const user = await currentUser(req);
    if (user?.role !== "TECH_LEAD") {
      return reply.code(403).send({ error: "Only a TECH_LEAD can approve resolutions (send x-user-email)" });
    }
    const { id } = IdParams.parse(req.params);
    const { resolution } = ApproveTicketInput.parse(req.body);
    const result = await approveResolution(id, resolution);
    return result ?? reply.code(404).send({ error: "Ticket not found" });
  });
}
