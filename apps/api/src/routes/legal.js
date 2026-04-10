export default async function legalRoutes(fastify) {
  fastify.get("/legal/policy-version/:type", async (request, reply) => {
    const { type } = request.params;
    const allowed = ["privacy", "terms", "cookie", "ai_usage"];
    if (!allowed.includes(type)) {
      return reply
        .code(400)
        .send({
          error: true,
          message: "Unknown policy type.",
          code: "VALIDATION_ERROR",
        });
    }

    const [row] = await fastify.sql`
      SELECT version_number, published_at FROM policy_versions
      WHERE policy_type = ${type} AND is_current = true
    `;

    reply.send({ data: row || null });
  });
}
