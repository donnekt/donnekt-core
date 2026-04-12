import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";
import { APP_URL } from "@inconnect/shared";

export default async function buildRoutes(fastify) {
  fastify.get("/builds", async (request, reply) => {
    const { limit, offset } = parsePagination(request.query);
    const { realm, pursuit, username } = request.query;

    let filter = fastify.sql`b.is_published = true AND b.is_private = false`;
    if (realm) filter = fastify.sql`${filter} AND b.realm_id = ${realm}`;
    if (pursuit) filter = fastify.sql`${filter} AND p.slug = ${pursuit}`;
    if (username) filter = fastify.sql`${filter} AND u.username = ${username}`;

    const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total
      FROM builds b
      JOIN users u   ON u.user_id = b.user_id
      LEFT JOIN pursuits p ON p.pursuit_id = u.primary_pursuit_id
      WHERE ${filter}
    `;
    const rows = await fastify.sql`
      SELECT b.build_id, b.title, b.description, b.build_type, b.created_at,
             b.og_image_url, b.embed_enabled,
             u.username, u.firstname, u.lastname,
             up.avatar_url, ui.display_uid,
             p.slug AS pursuit_slug,
             r.name AS realm_name, r.slug AS realm_slug,
             (SELECT COUNT(*)::int FROM build_reactions WHERE build_id = b.build_id) AS reaction_count
      FROM builds b
      JOIN users u              ON u.user_id = b.user_id
      LEFT JOIN user_profile up ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      LEFT JOIN pursuits p      ON p.pursuit_id = u.primary_pursuit_id
      LEFT JOIN realms r        ON r.realm_id = b.realm_id
      WHERE ${filter}
      ORDER BY b.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    reply.send(paginatedResponse(rows, total, limit, offset));
  });

  fastify.get("/builds/:buildId", async (request, reply) => {
    const [build] = await fastify.sql`
      SELECT b.*, u.username, u.firstname, u.lastname,
             up.avatar_url, ui.display_uid,
             p.slug AS pursuit_slug,
             r.name AS realm_name, r.slug AS realm_slug
      FROM builds b
      JOIN users u              ON u.user_id = b.user_id
      LEFT JOIN user_profile up ON up.user_id = u.user_id
      LEFT JOIN user_identity ui ON ui.user_id = u.user_id
      LEFT JOIN pursuits p      ON p.pursuit_id = u.primary_pursuit_id
      LEFT JOIN realms r        ON r.realm_id = b.realm_id
      WHERE b.build_id = ${request.params.buildId}
        AND (b.is_published = true OR b.user_id = ${request.user?.userId || 0})
    `;
    if (!build)
      throw new AppError("Build not found.", ERROR_CODES.NOT_FOUND, 404);
    reply.send({ data: build });
  });

  fastify.post(
    "/builds",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const {
        title,
        description,
        buildType = "build",
        realmId,
        isPrivate = false,
      } = request.body || {};

      if (!title?.trim())
        throw new AppError(
          "Title is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      const validTypes = [
        "project",
        "artwork",
        "tutorial",
        "build",
        "blackboard",
      ];
      if (!validTypes.includes(buildType))
        throw new AppError(
          "Invalid build type.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const [build] = await fastify.sql`
      INSERT INTO builds (user_id, title, description, build_type, realm_id, is_private, is_published, created_at, updated_at)
      VALUES (
        ${request.user.userId},
        ${title.trim()},
        ${description || null},
        ${buildType},
        ${realmId || null},
        ${isPrivate},
        false,
        NOW(), NOW()
      )
      RETURNING build_id, title, build_type, created_at
    `;

      await fastify.sql`
      INSERT INTO content_events (build_id, event_type, user_id, created_at)
      VALUES (${build.buildId}, 'created', ${request.user.userId}, NOW())
    `;

      reply.code(201).send({ data: build, message: "Build created." });
    },
  );

  fastify.patch(
    "/builds/:buildId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { title, description, isPublished, isPrivate } = request.body || {};
      const { buildId } = request.params;

      const [existing] = await fastify.sql`
      SELECT build_id, user_id FROM builds WHERE build_id = ${buildId}
    `;
      if (!existing)
        throw new AppError("Build not found.", ERROR_CODES.NOT_FOUND, 404);
      if (existing.userId !== request.user.userId)
        throw new AppError("Not your build.", ERROR_CODES.FORBIDDEN, 403);

      const updates = { updated_at: fastify.sql`NOW()` };
      if (title !== undefined) updates.title = title.trim();
      if (description !== undefined) updates.description = description;
      if (isPublished !== undefined) updates.is_published = isPublished;
      if (isPrivate !== undefined) updates.is_private = isPrivate;

      await fastify.sql`UPDATE builds SET ${fastify.sql(updates)} WHERE build_id = ${buildId}`;

      await fastify.sql`
      INSERT INTO content_events (build_id, event_type, user_id, created_at)
      VALUES (${buildId}, 'updated', ${request.user.userId}, NOW())
    `;

      reply.send({ data: null, message: "Build updated." });
    },
  );

  fastify.delete(
    "/builds/:buildId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const [existing] = await fastify.sql`
      SELECT user_id FROM builds WHERE build_id = ${request.params.buildId}
    `;
      if (!existing)
        throw new AppError("Build not found.", ERROR_CODES.NOT_FOUND, 404);
      if (existing.userId !== request.user.userId)
        throw new AppError("Not your build.", ERROR_CODES.FORBIDDEN, 403);

      await fastify.sql`DELETE FROM builds WHERE build_id = ${request.params.buildId}`;
      reply.code(204).send();
    },
  );

  fastify.post(
    "/builds/:buildId/react",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { reactionType } = request.body || {};
      const validReactions = [
        "fire",
        "nod",
        "vibe",
        "build",
        "respect",
        "spark",
        "collect",
        "award",
      ];
      if (!validReactions.includes(reactionType)) {
        throw new AppError(
          "Invalid reaction type.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }

      const [existing] = await fastify.sql`
      SELECT 1 FROM build_reactions
      WHERE build_id = ${request.params.buildId} AND user_id = ${request.user.userId} AND reaction_type = ${reactionType}
    `;
      if (existing) {
        await fastify.sql`
        DELETE FROM build_reactions
        WHERE build_id = ${request.params.buildId} AND user_id = ${request.user.userId} AND reaction_type = ${reactionType}
      `;
        return reply.send({
          data: { reacted: false },
          message: "Reaction removed.",
        });
      }

      await fastify.sql`
      INSERT INTO build_reactions (build_id, user_id, reaction_type, created_at)
      VALUES (${request.params.buildId}, ${request.user.userId}, ${reactionType}, NOW())
    `;
      reply.send({
        data: { reacted: true, reactionType },
        message: "Reacted.",
      });
    },
  );

  fastify.get("/builds/:buildId/share", async (request, reply) => {
    const [build] = await fastify.sql`
      SELECT build_id, title, og_description, og_image_url, embed_enabled
      FROM builds WHERE build_id = ${request.params.buildId} AND is_published = true
    `;
    if (!build)
      throw new AppError("Build not found.", ERROR_CODES.NOT_FOUND, 404);

    reply.send({
      data: {
        shareUrl: `${APP_URL}/builds/${build.buildId}`,
        embedCode: build.embedEnabled
          ? `<iframe src="${APP_URL}/embed/builds/${build.buildId}" width="680" height="400" frameborder="0" allowfullscreen></iframe>`
          : null,
        og: {
          title: build.title,
          description: build.ogDescription,
          image: build.ogImageUrl,
        },
      },
    });
  });
}
