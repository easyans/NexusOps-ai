import Fastify, { type FastifyServerOptions } from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";
import { ticketRoutes } from "./routes/tickets.routes.js";
import { knowledgeRoutes } from "./routes/knowledge.routes.js";

export async function buildApp(opts: FastifyServerOptions = { logger: true }) {
  const app = Fastify(opts);
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: "Validation failed", issues: err.issues });
    }
    req.log.error({ err }, "unhandled error");
    return reply.code(500).send({ error: "Internal server error" });
  });

  app.get("/health", async () => ({ status: "ok", service: "nexusops-api" }));
  await app.register(ticketRoutes);
  await app.register(knowledgeRoutes);
  return app;
}
