import "dotenv/config";
import Fastify from "fastify";
import { randomUUID } from "crypto";

import cookie from "@fastify/cookie";
import dbPlugin from "./plugins/db.js";
import corsPlugin from "./plugins/cors.js";
import authPlugin from "./plugins/auth.js";
import securityPlugin from "./plugins/security.js";
import rateLimitPlugin from "./plugins/ratelimit.js";

import errorRoutes from "./routes/errors.js";
import authRoutes from "./routes/auth.js";
import legalRoutes from "./routes/legal.js";
import userRoutes from "./routes/users.js";
import buildRoutes from "./routes/builds.js";
import realmRoutes from "./routes/realms.js";
import faqtorRoutes from "./routes/faqtor.js";
import signalRoutes from "./routes/signals.js";
import siteRoutes from "./routes/site.js";
import paymentRoutes from "./routes/payments.js";
import launchpadRoutes from "./routes/launchpads.js";
import assessmentRoutes from "./routes/assessments.js";
import certRoutes from "./routes/certifications.js";

import { APP_API_URL } from "@inconnect/shared";

const isDev = process.env.NODE_ENV !== "production";

const fastify = Fastify({
  logger: {
    level: isDev ? "info" : "warn",
    ...(isDev && {
      transport: { target: "pino-pretty", options: { colorize: true } },
    }),
  },
  genReqId: () => randomUUID(),
  trustProxy: true,
});

await fastify.register(cookie);
await fastify.register(securityPlugin);
await fastify.register(corsPlugin);
await fastify.register(rateLimitPlugin);
await fastify.register(authPlugin);
await fastify.register(dbPlugin);

fastify.setErrorHandler(async (error, request, reply) => {
  const requestId = request.id;
  if (error.validation) {
    return reply.code(422).send({
      error: true,
      message: "Validation failed.",
      code: "VALIDATION_ERROR",
      details: error.validation,
      requestId,
    });
  }
  const statusCode = error.statusCode || 400;
  const isAppError = error.name === "AppError";
  const isKnown = isAppError || statusCode < 500;

  if (!isDev && !isKnown) {
    setImmediate(async () => {
      try {
        await fastify.sql`
          INSERT INTO server_errors (source, message, stack_trace, request_id, user_id, created_at)
          VALUES ('server', ${String(error.message).slice(0, 500)},
                  ${String(error.stack || "").slice(0, 5000)}, ${requestId},
                  ${request.user?.userId || null}, NOW())
        `;
      } catch {}
    });
  }

  reply.code(isKnown ? statusCode : 500).send({
    error: true,
    message: isKnown
      ? error.message
      : "Something went wrong. Our team has been notified.",
    code: error.code || "INTERNAL",
    requestId,
    ...(isDev && { stack: error.stack }),
  });
});

fastify.get("/health", async () => ({
  status: "ok",
  service: APP_API_URL,
  timestamp: new Date().toISOString(),
}));

const P = "/api/v1";
await fastify.register(errorRoutes, { prefix: P });
await fastify.register(authRoutes, { prefix: P });
await fastify.register(legalRoutes, { prefix: P });
await fastify.register(userRoutes, { prefix: P });
await fastify.register(buildRoutes, { prefix: P });
await fastify.register(realmRoutes, { prefix: P });
await fastify.register(faqtorRoutes, { prefix: P });
await fastify.register(signalRoutes, { prefix: P });
await fastify.register(siteRoutes, { prefix: P });
await fastify.register(paymentRoutes, { prefix: P });
await fastify.register(launchpadRoutes, { prefix: P });
await fastify.register(assessmentRoutes, { prefix: P });
await fastify.register(certRoutes, { prefix: P });

const port = parseInt(process.env.PORT) || 5575;
const host = process.env.HOST || "0.0.0.0";

try {
  await fastify.listen({ port, host });
  fastify.log.info(`API listening on ${host}:${port}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
