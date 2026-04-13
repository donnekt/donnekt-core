import { issueCertificate, verifyCert } from "../services/cert.service.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";
import { ROLES } from "@inconnect/shared";
import { parsePagination, paginatedResponse } from "../utils/paginate.js";

export default async function certRoutes(fastify) {
  fastify.get("/certifications/verify/:certNumber", async (request, reply) => {
    const result = await verifyCert(fastify.sql, request.params.certNumber);
    if (!result)
      throw new AppError("Certificate not found.", ERROR_CODES.NOT_FOUND, 404);
    reply.send({ data: result });
  });

  fastify.get(
    "/certifications/mine",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { limit, offset } = parsePagination(request.query);
      const userId = request.user.userId;

      const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM certifications WHERE user_id = ${userId}
    `;
      const rows = await fastify.sql`
      SELECT c.cert_id, c.cert_number, c.issued_at, c.is_revoked,
             l.title AS course_title
      FROM certifications c
      LEFT JOIN launchpad_listings l ON l.listing_id = c.listing_id
      WHERE c.user_id = ${userId}
      ORDER BY c.issued_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
      reply.send(paginatedResponse(rows, total, limit, offset));
    },
  );

  fastify.post(
    "/certifications/issue",
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      if (
        ![ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.NAVIGATOR].includes(
          request.user.role,
        )
      ) {
        throw new AppError(
          "Navigator or admin access required.",
          ERROR_CODES.FORBIDDEN,
          403,
        );
      }
      const { userId, listingId, applicationId } = request.body || {};
      if (!userId || !listingId)
        throw new AppError(
          "userId and listingId required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const cert = await issueCertificate(fastify.sql, {
        userId,
        listingId,
        applicationId,
      });
      reply.code(201).send({ data: cert, message: "Certificate issued." });
    },
  );
}
