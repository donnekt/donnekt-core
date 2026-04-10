export default async function errorRoutes(fastify) {
  fastify.post(
    "/errors/client",
    {
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    },
    async (request, reply) => {
      const { message, stack, url, userAgent } = request.body || {};

      setImmediate(async () => {
        try {
          await fastify.sql`
          INSERT INTO server_errors
            (source, message, stack_trace, url, user_id, created_at)
          VALUES (
            'client',
            ${String(message || "").slice(0, 500)},
            ${String(stack || "").slice(0, 5000)},
            ${String(url || "").slice(0, 500)},
            ${request.user?.userId || null},
            NOW()
          )
        `;
        } catch {}
      });

      reply.code(204).send();
    },
  );
}
