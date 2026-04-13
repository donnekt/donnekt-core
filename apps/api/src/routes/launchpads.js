import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function launchpadRoutes(fastify) {
  fastify.get("/launchpads", async (request, reply) => {
    const { limit, offset } = parsePagination(request.query);
    const { pursuit, status = "open" } = request.query;

    let filter = fastify.sql`l.status = ${status} AND l.is_published = true`;
    if (pursuit) filter = fastify.sql`${filter} AND p.slug = ${pursuit}`;

    const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM launchpad_listings l
      LEFT JOIN pursuits p ON p.pursuit_id = l.pursuit_id
      WHERE ${filter}
    `;
    const rows = await fastify.sql`
      SELECT l.listing_id, l.title, l.description, l.mode, l.status,
             l.price, l.currency, l.discount_school_pct,
             l.duration_weeks, l.max_seats, l.seats_taken,
             l.application_deadline, l.start_date,
             l.has_assessment, l.has_certificate,
             l.created_at,
             p.name AS pursuit_name, p.slug AS pursuit_slug,
             u.username AS navigator_username, up.avatar_url AS navigator_avatar,
             (l.max_seats - l.seats_taken) AS seats_available
      FROM launchpad_listings l
      LEFT JOIN pursuits p      ON p.pursuit_id = l.pursuit_id
      LEFT JOIN users u         ON u.user_id = l.created_by
      LEFT JOIN user_profile up ON up.user_id = l.created_by
      WHERE ${filter}
      ORDER BY l.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    reply.send(paginatedResponse(rows, total, limit, offset));
  });

  fastify.get("/launchpads/:listingId", async (request, reply) => {
    const [listing] = await fastify.sql`
      SELECT l.*, p.name AS pursuit_name, p.slug AS pursuit_slug,
             u.username AS navigator_username, u.firstname AS navigator_firstname,
             up.avatar_url AS navigator_avatar, up.tagline AS navigator_tagline,
             (l.max_seats - l.seats_taken) AS seats_available
      FROM launchpad_listings l
      LEFT JOIN pursuits p      ON p.pursuit_id = l.pursuit_id
      LEFT JOIN users u         ON u.user_id = l.created_by
      LEFT JOIN user_profile up ON up.user_id = l.created_by
      WHERE l.listing_id = ${request.params.listingId} AND l.is_published = true
    `;
    if (!listing)
      throw new AppError("Launchpad not found.", ERROR_CODES.NOT_FOUND, 404);
    reply.send({ data: listing });
  });

  fastify.post(
    "/launchpads/:listingId/apply",
    {
      onRequest: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 hour" } },
    },
    async (request, reply) => {
      const listingId = parseInt(request.params.listingId);
      const userId = request.user.userId;
      const { motivationNote, couponCode } = request.body || {};

      const [listing] = await fastify.sql`
      SELECT listing_id, status, seats_taken, max_seats, has_assessment,
             price, currency, application_deadline
      FROM launchpad_listings
      WHERE listing_id = ${listingId} AND is_published = true
    `;
      if (!listing)
        throw new AppError("Launchpad not found.", ERROR_CODES.NOT_FOUND, 404);
      if (listing.status !== "open")
        throw new AppError(
          "This Launchpad is not accepting applications.",
          ERROR_CODES.FORBIDDEN,
          403,
        );
      if (
        listing.applicationDeadline &&
        new Date(listing.applicationDeadline) < new Date()
      ) {
        throw new AppError(
          "Application deadline has passed.",
          ERROR_CODES.FORBIDDEN,
          403,
        );
      }
      if (listing.seatsTaken >= listing.maxSeats) {
        throw new AppError("No seats available.", ERROR_CODES.CONFLICT, 409);
      }

      const [existing] = await fastify.sql`
      SELECT application_id FROM launchpad_applications
      WHERE listing_id = ${listingId} AND user_id = ${userId}
    `;
      if (existing)
        throw new AppError(
          "You have already applied.",
          ERROR_CODES.CONFLICT,
          409,
        );

      let finalPrice = Number(listing.price);
      let couponId = null;

      if (couponCode) {
        const [coupon] = await fastify.sql`
        SELECT coupon_id, discount_pct, usage_count, usage_limit, expires_at
        FROM coupons
        WHERE code = ${couponCode.toUpperCase()} AND listing_id = ${listingId} AND is_active = true
      `;
        if (
          coupon &&
          (!coupon.expiresAt || new Date(coupon.expiresAt) > new Date()) &&
          (!coupon.usageLimit || coupon.usageCount < coupon.usageLimit)
        ) {
          finalPrice = finalPrice * (1 - coupon.discountPct / 100);
          couponId = coupon.couponId;
          await fastify.sql`
          UPDATE coupons SET usage_count = usage_count + 1 WHERE coupon_id = ${couponId}
        `;
        }
      }

      const [app] = await fastify.sql`
      INSERT INTO launchpad_applications
        (listing_id, user_id, motivation_note, coupon_id, final_price, status, applied_at)
      VALUES (
        ${listingId}, ${userId}, ${motivationNote || null},
        ${couponId}, ${finalPrice}, ${listing.hasAssessment ? "pending_assessment" : "pending_payment"},
        NOW()
      )
      RETURNING application_id, status, final_price
    `;

      reply.code(201).send({
        data: app,
        message: listing.hasAssessment
          ? "Application submitted. Complete the assessment to proceed."
          : "Application submitted. Proceed to payment.",
      });
    },
  );

  fastify.get("/launchpads/:listingId/coupon/:code", async (request, reply) => {
    const [coupon] = await fastify.sql`
      SELECT coupon_id, discount_pct, expires_at, usage_count, usage_limit
      FROM coupons
      WHERE code = ${request.params.code.toUpperCase()}
        AND listing_id = ${request.params.listingId}
        AND is_active = true
        AND (expires_at IS NULL OR expires_at > NOW())
        AND (usage_limit IS NULL OR usage_count < usage_limit)
    `;
    if (!coupon)
      throw new AppError(
        "Invalid or expired coupon.",
        ERROR_CODES.NOT_FOUND,
        404,
      );
    reply.send({ data: { discountPct: coupon.discountPct } });
  });
}
