import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function faqtorRoutes(fastify) {
  fastify.get("/faqtor", async (request, reply) => {
    const { limit, offset } = parsePagination(request.query);
    const { realm, search } = request.query;

    let filter = fastify.sql`f.is_closed = false`;
    if (realm) filter = fastify.sql`${filter} AND f.realm_id = ${realm}`;
    if (search)
      filter = fastify.sql`${filter} AND (f.title ILIKE ${"%" + search + "%"} OR f.body ILIKE ${"%" + search + "%"})`;

    const [{ total }] =
      await fastify.sql`SELECT COUNT(*)::int AS total FROM faqtor f WHERE ${filter}`;
    const rows = await fastify.sql`
      SELECT f.faqtor_id, f.title, f.body, f.tags, f.view_count, f.created_at,
             u.username, up.avatar_url, ui.display_uid,
             (SELECT COUNT(*)::int FROM faqtor_answers WHERE faqtor_id = f.faqtor_id) AS answer_count,
             (SELECT COUNT(*)::int FROM faqtor_votes WHERE faqtor_id = f.faqtor_id AND is_upvote = true) AS vote_count,
             fa.answer_id IS NOT NULL AS has_accepted
      FROM faqtor f
      JOIN users u               ON u.user_id = f.user_id
      LEFT JOIN user_profile up  ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      LEFT JOIN faqtor_answers fa ON fa.faqtor_id = f.faqtor_id AND fa.is_accepted = true
      WHERE ${filter}
      ORDER BY f.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    reply.send(paginatedResponse(rows, total, limit, offset));
  });

  fastify.post(
    "/faqtor",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { title, body, tags, realmId } = request.body || {};
      if (!title?.trim() || !body?.trim()) {
        throw new AppError(
          "Title and body are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }

      const [q] = await fastify.sql`
      INSERT INTO faqtor (user_id, realm_id, title, body, tags, created_at)
      VALUES (${request.user.userId}, ${realmId || null}, ${title.trim()}, ${body.trim()}, ${tags || null}, NOW())
      RETURNING faqtor_id, title, created_at
    `;
      reply.code(201).send({ data: q, message: "Question posted." });
    },
  );

  fastify.get("/faqtor/:faqtorId/answers", async (request, reply) => {
    const rows = await fastify.sql`
      SELECT a.answer_id, a.body, a.is_accepted, a.created_at,
             u.username, up.avatar_url, ui.display_uid,
             (SELECT COUNT(*)::int FROM faqtor_votes WHERE answer_id = a.answer_id AND is_upvote = true) AS vote_count
      FROM faqtor_answers a
      JOIN users u               ON u.user_id = a.user_id
      LEFT JOIN user_profile up  ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      WHERE a.faqtor_id = ${request.params.faqtorId}
      ORDER BY a.is_accepted DESC, vote_count DESC, a.created_at ASC
    `;
    reply.send({ data: rows });
  });

  fastify.post(
    "/faqtor/:faqtorId/answers",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { body } = request.body || {};
      if (!body?.trim())
        throw new AppError(
          "Answer body is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const [a] = await fastify.sql`
      INSERT INTO faqtor_answers (faqtor_id, user_id, body, created_at)
      VALUES (${request.params.faqtorId}, ${request.user.userId}, ${body.trim()}, NOW())
      RETURNING answer_id, body, created_at
    `;
      reply.code(201).send({ data: a, message: "Answer posted." });
    },
  );

  fastify.patch(
    "/faqtor/:faqtorId/answers/:answerId/accept",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const [question] = await fastify.sql`
      SELECT user_id FROM faqtor WHERE faqtor_id = ${request.params.faqtorId}
    `;
      if (!question || question.userId !== request.user.userId) {
        throw new AppError(
          "Only the question author can accept an answer.",
          ERROR_CODES.FORBIDDEN,
          403,
        );
      }

      await fastify.sql`
      UPDATE faqtor_answers SET is_accepted = false WHERE faqtor_id = ${request.params.faqtorId}
    `;
      await fastify.sql`
      UPDATE faqtor_answers SET is_accepted = true WHERE answer_id = ${request.params.answerId}
    `;
      reply.send({ data: null, message: "Answer accepted." });
    },
  );

  fastify.post(
    "/faqtor/:faqtorId/vote",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { isUpvote = true } = request.body || {};
      const [existing] = await fastify.sql`
      SELECT vote_id FROM faqtor_votes
      WHERE faqtor_id = ${request.params.faqtorId} AND user_id = ${request.user.userId}
    `;
      if (existing) {
        await fastify.sql`DELETE FROM faqtor_votes WHERE vote_id = ${existing.voteId}`;
        return reply.send({ data: { voted: false }, message: "Vote removed." });
      }
      await fastify.sql`
      INSERT INTO faqtor_votes (faqtor_id, user_id, is_upvote, created_at)
      VALUES (${request.params.faqtorId}, ${request.user.userId}, ${isUpvote}, NOW())
    `;
      reply.send({ data: { voted: true }, message: "Voted." });
    },
  );
}
