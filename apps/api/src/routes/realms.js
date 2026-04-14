import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function realmRoutes(fastify) {
  fastify.get("/realms", async (request, reply) => {
    const { limit, offset } = parsePagination(request.query);
    const { pursuit } = request.query;
    let filter = fastify.sql`r.is_public = true`;
    if (pursuit) filter = fastify.sql`${filter} AND p.slug = ${pursuit}`;

    const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM realms r
      LEFT JOIN pursuits p ON p.pursuit_id = r.pursuit_id WHERE ${filter}
    `;
    const rows = await fastify.sql`
      SELECT r.realm_id, r.name, r.slug, r.description, r.avatar_url,
             r.category, r.join_policy, r.created_at,
             p.name AS pursuit_name, p.slug AS pursuit_slug,
             (SELECT COUNT(*)::int FROM realm_members WHERE realm_id = r.realm_id) AS member_count
      FROM realms r
      LEFT JOIN pursuits p ON p.pursuit_id = r.pursuit_id
      WHERE ${filter}
      ORDER BY member_count DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    reply.send(paginatedResponse(rows, total, limit, offset));
  });

  fastify.get("/realms/:slug", async (request, reply) => {
    const [realm] = await fastify.sql`
      SELECT r.*, p.name AS pursuit_name, p.slug AS pursuit_slug,
             (SELECT COUNT(*)::int FROM realm_members WHERE realm_id = r.realm_id) AS member_count,
             u.username AS created_by_username
      FROM realms r
      LEFT JOIN pursuits p ON p.pursuit_id = r.pursuit_id
      LEFT JOIN users    u ON u.user_id    = r.created_by
      WHERE r.slug = ${request.params.slug}
    `;
    if (!realm)
      throw new AppError("Realm not found.", ERROR_CODES.NOT_FOUND, 404);
    reply.send({ data: realm });
  });

  fastify.post(
    "/realms/:realmId/join",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const realmId = parseInt(request.params.realmId);
      const userId = request.user.userId;
      const [realm] = await fastify.sql`
      SELECT realm_id, join_policy FROM realms WHERE realm_id = ${realmId} AND is_public = true
    `;
      if (!realm)
        throw new AppError("Realm not found.", ERROR_CODES.NOT_FOUND, 404);
      const [already] = await fastify.sql`
      SELECT 1 FROM realm_members WHERE realm_id = ${realmId} AND user_id = ${userId}
    `;
      if (already)
        throw new AppError("Already a member.", ERROR_CODES.CONFLICT, 409);

      const status = realm.joinPolicy === "open" ? "active" : "pending";
      await fastify.sql`
      INSERT INTO realm_members (realm_id, user_id, status, joined_at)
      VALUES (${realmId}, ${userId}, ${status}, NOW())
    `;
      reply.send({
        data: { status },
        message:
          status === "active" ? "Joined realm." : "Join request submitted.",
      });
    },
  );

  fastify.delete(
    "/realms/:realmId/leave",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      await fastify.sql`
      DELETE FROM realm_members
      WHERE realm_id = ${request.params.realmId} AND user_id = ${request.user.userId}
    `;
      reply.send({ data: null, message: "Left realm." });
    },
  );

  fastify.get("/realms/:realmId/leaderboard", async (request, reply) => {
    const rows = await fastify.sql`
      SELECT rl.rank, rl.builds_count, rl.sparks_received, rl.reactions_received, rl.week_start,
             u.username, u.firstname,
             up.avatar_url,
             ui.display_uid
      FROM realm_leaderboard rl
      JOIN  users         u  ON u.user_id  = rl.user_id
      LEFT JOIN user_profile  up ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      WHERE rl.realm_id = ${request.params.realmId}
        AND rl.week_start = (
          SELECT MAX(week_start) FROM realm_leaderboard WHERE realm_id = ${request.params.realmId}
        )
      ORDER BY rl.rank ASC LIMIT 20
    `;
    reply.send({ data: rows });
  });
}
