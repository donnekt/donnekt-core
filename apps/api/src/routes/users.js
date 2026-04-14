import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function userRoutes(fastify) {
  fastify.get(
    "/users/me",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const [user] = await fastify.sql`
      SELECT
        u.user_id, u.firstname, u.lastname, u.username, u.email,
        u.telephone, u.date_of_birth, u.gender,
        u.account_status, u.email_verified, u.primary_pursuit_id, u.created_at,
        r.name  AS role,
        ui.display_uid, ui.is_verified,
        up.tagline, up.user_current_role, up.strongest_skill,
        up.city, up.avatar_url, up.current_climb_id,
        up.profile_completion,
        p.name  AS pursuit_name, p.slug AS pursuit_slug,
        c.climb_name, c.climb_order,
        uc.language, uc.notif_channel, uc.ai_training_consent,
        uc.broadcast_consent
      FROM users u
      JOIN  roles r         ON r.role_id      = u.role_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      LEFT JOIN user_profile  up ON up.user_id = u.user_id
      LEFT JOIN pursuits      p  ON p.pursuit_id = u.primary_pursuit_id
      LEFT JOIN climbs        c  ON c.climb_id   = up.current_climb_id
      LEFT JOIN user_controls uc ON uc.user_id   = u.user_id
      WHERE u.user_id = ${request.user.userId}
    `;
      if (!user)
        throw new AppError("User not found.", ERROR_CODES.NOT_FOUND, 404);
      reply.send({ data: user });
    },
  );

  fastify.get("/users/:username", async (request, reply) => {
    const [user] = await fastify.sql`
      SELECT
        u.user_id, u.firstname, u.lastname, u.username,
        u.account_status, u.created_at,
        ui.display_uid, ui.is_verified,
        up.tagline, up.user_current_role, up.strongest_skill,
        up.avatar_url, up.current_climb_id,
        p.name  AS pursuit_name, p.slug AS pursuit_slug,
        c.climb_name, c.climb_order,
        (SELECT COUNT(*)::int FROM nekt_connections WHERE to_user_id   = u.user_id) AS nekt_count,
        (SELECT COUNT(*)::int FROM builds
          WHERE user_id = u.user_id AND is_published = true AND is_private = false) AS build_count
      FROM users u
      LEFT JOIN user_identity ui ON ui.user_id    = u.user_id
      LEFT JOIN user_profile  up ON up.user_id    = u.user_id
      LEFT JOIN pursuits       p ON p.pursuit_id  = u.primary_pursuit_id
      LEFT JOIN climbs         c ON c.climb_id    = up.current_climb_id
      WHERE u.username = ${request.params.username}
        AND u.account_status = 'active'
    `;
    if (!user)
      throw new AppError("Nektizen not found.", ERROR_CODES.NOT_FOUND, 404);
    reply.send({ data: user });
  });

  fastify.patch(
    "/users/me/profile",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { tagline, currentRole, strongestSkill, city } = request.body || {};

      if (tagline !== undefined) {
        if (typeof tagline !== "string" || tagline.length > 160)
          throw new AppError(
            "Tagline must be 160 characters or fewer.",
            ERROR_CODES.VALIDATION_ERROR,
            422,
          );
        await fastify.sql`
        UPDATE user_profile SET tagline = ${tagline}, updated_at = NOW()
        WHERE user_id = ${request.user.userId}
      `;
      }
      if (currentRole !== undefined) {
        await fastify.sql`
        UPDATE user_profile SET user_current_role = ${currentRole}, updated_at = NOW()
        WHERE user_id = ${request.user.userId}
      `;
      }
      if (strongestSkill !== undefined) {
        await fastify.sql`
        UPDATE user_profile SET strongest_skill = ${strongestSkill}, updated_at = NOW()
        WHERE user_id = ${request.user.userId}
      `;
      }
      if (city !== undefined) {
        await fastify.sql`
        UPDATE user_profile SET city = ${city}, updated_at = NOW()
        WHERE user_id = ${request.user.userId}
      `;
      }
      reply.send({ data: null, message: "Profile updated." });
    },
  );

  fastify.patch(
    "/users/me/controls",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { language, notifChannel, aiTrainingConsent, broadcastConsent } =
        request.body || {};
      const allowed = ["en", "fr", "sw", "rw", "de"];

      if (language && !allowed.includes(language))
        throw new AppError(
          "Unsupported language.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      if (language !== undefined) {
        await fastify.sql`
        UPDATE user_controls SET language = ${language} WHERE user_id = ${request.user.userId}
      `;
      }
      if (notifChannel !== undefined) {
        await fastify.sql`
        UPDATE user_controls SET notif_channel = ${notifChannel} WHERE user_id = ${request.user.userId}
      `;
      }
      if (aiTrainingConsent !== undefined) {
        await fastify.sql`
        UPDATE user_controls SET ai_training_consent = ${aiTrainingConsent}
        WHERE user_id = ${request.user.userId}
      `;
        const { logConsent } = await import("../services/audit.service.js");
        await logConsent(fastify.sql, {
          userId: request.user.userId,
          consentType: "ai_training",
          action: aiTrainingConsent ? "granted" : "revoked",
          version: "1.0",
          ipAddress: request.clientIp,
          userAgent: request.headers["user-agent"],
        });
      }
      if (broadcastConsent !== undefined) {
        await fastify.sql`
        UPDATE user_controls SET broadcast_consent = ${broadcastConsent}
        WHERE user_id = ${request.user.userId}
      `;
      }

      reply.send({ data: null, message: "Controls updated." });
    },
  );

  fastify.post(
    "/users/me/data-request",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { requestType, details } = request.body || {};
      const validTypes = [
        "access",
        "erasure",
        "portability",
        "rectification",
        "restrict",
        "object",
      ];
      if (!validTypes.includes(requestType))
        throw new AppError(
          "Invalid request type.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const [req] = await fastify.sql`
      INSERT INTO data_requests (user_id, request_type, details, requested_at, due_at)
      VALUES (${request.user.userId}, ${requestType}, ${details || null}, NOW(), ${dueAt})
      RETURNING request_id, requested_at, due_at
    `;
      reply.code(201).send({
        data: req,
        message:
          "Request submitted. We will respond within 30 days as required by law.",
      });
    },
  );

  fastify.get(
    "/users/me/nekt-connections",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { limit, offset } = parsePagination(request.query);
      const userId = request.user.userId;

      const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM nekt_connections WHERE from_user_id = ${userId}
    `;
      const rows = await fastify.sql`
      SELECT u.user_id, u.username, u.firstname, u.lastname,
             up.avatar_url, up.tagline,
             ui.display_uid,
             nc.nekted_at
      FROM nekt_connections nc
      JOIN  users        u  ON u.user_id  = nc.to_user_id
      LEFT JOIN user_profile  up ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      WHERE nc.from_user_id = ${userId}
      ORDER BY nc.nekted_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
      reply.send(paginatedResponse(rows, total, limit, offset));
    },
  );

  fastify.post(
    "/users/:targetId/nekt",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const targetId = parseInt(request.params.targetId);
      const fromId = request.user.userId;
      if (targetId === fromId)
        throw new AppError(
          "You cannot nekt yourself.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const [existing] = await fastify.sql`
      SELECT 1 FROM nekt_connections WHERE from_user_id = ${fromId} AND to_user_id = ${targetId}
    `;
      if (existing) {
        await fastify.sql`
        DELETE FROM nekt_connections WHERE from_user_id = ${fromId} AND to_user_id = ${targetId}
      `;
        return reply.send({ data: { nekted: false }, message: "Unnekted." });
      }
      await fastify.sql`
      INSERT INTO nekt_connections (from_user_id, to_user_id)
      VALUES (${fromId}, ${targetId})
    `;
      reply.send({ data: { nekted: true }, message: "Nekted." });
    },
  );
}
