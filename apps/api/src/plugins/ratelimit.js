import rateLimit from "@fastify/rate-limit";

async function rateLimitPlugin(fastify) {
  await fastify.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: "15 minutes",
    keyGenerator: (request) => request.clientIp || request.ip,
    errorResponseBuilder(_req, context) {
      return {
        error: true,
        message: `Too many requests. Try again in ${Math.ceil(context.ttl / 1000)} seconds.`,
        code: "RATE_LIMITED",
      };
    },
  });
}

rateLimitPlugin[Symbol.for("skip-override")] = true;
rateLimitPlugin[Symbol.for("fastify.display-name")] = "ratelimit";

export default rateLimitPlugin;
