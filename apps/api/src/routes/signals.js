import { parsePagination, paginatedResponse } from "../utils/paginate.js";

export default async function signalRoutes(fastify) {
  fastify.get(
    "/signals",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { limit, offset } = parsePagination(request.query);
      const userId = request.user.userId;

      const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM signals WHERE user_id = ${userId}
    `;
      const rows = await fastify.sql`
      SELECT signal_id, title, body, signal_type, is_read, created_at
      FROM signals
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
      reply.send(paginatedResponse(rows, total, limit, offset));
    },
  );

  fastify.patch(
    "/signals/:signalId/read",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { signalId } = request.params;
      await fastify.sql`
      UPDATE signals SET is_read = true
      WHERE signal_id = ${signalId} AND user_id = ${request.user.userId}
    `;
      reply.send({ data: null, message: "Marked as read." });
    },
  );

  fastify.patch(
    "/signals/read-all",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      await fastify.sql`
      UPDATE signals SET is_read = true WHERE user_id = ${request.user.userId} AND is_read = false
    `;
      reply.send({ data: null, message: "All signals marked as read." });
    },
  );

  fastify.delete(
    "/signals/:signalId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      await fastify.sql`
      DELETE FROM signals WHERE signal_id = ${request.params.signalId} AND user_id = ${request.user.userId}
    `;
      reply.code(204).send();
    },
  );

  fastify.get(
    "/signals/unread-count",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const [{ count }] = await fastify.sql`
      SELECT COUNT(*)::int AS count FROM signals
      WHERE user_id = ${request.user.userId} AND is_read = false
    `;
      reply.send({ data: { count } });
    },
  );
}
