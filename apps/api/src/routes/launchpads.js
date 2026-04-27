import { parsePagination, paginatedResponse } from "../utils/paginate.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function launchpadRoutes(fastify) {
  fastify.get("/launchpads", async (request, reply) => {
    const { limit, offset } = parsePagination(request.query);
    const { pursuit } = request.query;

    let filter = fastify.sql`l.is_active = true AND l.is_published = true`;
    if (pursuit) filter = fastify.sql`${filter} AND p.slug = ${pursuit}`;

    const [{ total }] = await fastify.sql`
      SELECT COUNT(*)::int AS total FROM launchpad_listings l
      LEFT JOIN pursuits p ON p.pursuit_id = l.pursuit_id
      WHERE ${filter}
    `;
    const rows = await fastify.sql`
      SELECT l.listing_id, l.title, l.description, l.mode, l.track,
             l.price, l.currency, l.discount_school_pct,
             l.duration_weeks, l.max_seats, l.seats_taken,
             l.seats, l.enrolled_count,
             l.application_deadline, l.start_date,
             l.has_assessment, l.has_certificate,
             l.created_at,
             p.name AS pursuit_name, p.slug AS pursuit_slug,
             u.username AS navigator_username,
             up.avatar_url AS navigator_avatar,
             GREATEST(0, COALESCE(l.max_seats, l.seats, 0) - COALESCE(l.seats_taken, l.enrolled_count, 0)) AS seats_available
      FROM launchpad_listings l
      LEFT JOIN pursuits      p  ON p.pursuit_id = l.pursuit_id
      LEFT JOIN users         u  ON u.user_id     = l.created_by
      LEFT JOIN user_profile  up ON up.user_id    = l.created_by
      WHERE ${filter}
      ORDER BY l.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    reply.send(paginatedResponse(rows, total, limit, offset));
  });

  fastify.get("/launchpads/:listingId", async (request, reply) => {
    const [listing] = await fastify.sql`
      SELECT l.*,
             p.name AS pursuit_name, p.slug AS pursuit_slug,
             u.username AS navigator_username,
             u.firstname AS navigator_firstname,
             up.avatar_url AS navigator_avatar,
             up.tagline AS navigator_tagline,
             GREATEST(0, COALESCE(l.max_seats, l.seats, 0) - COALESCE(l.seats_taken, l.enrolled_count, 0)) AS seats_available
      FROM launchpad_listings l
      LEFT JOIN pursuits      p  ON p.pursuit_id = l.pursuit_id
      LEFT JOIN users         u  ON u.user_id     = l.created_by
      LEFT JOIN user_profile  up ON up.user_id    = l.created_by
      WHERE l.listing_id = ${request.params.listingId}
        AND l.is_active = true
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
      const { motivationNote, discountCode } = request.body || {};

      const [listing] = await fastify.sql`
      SELECT listing_id, is_active, is_published, seats, enrolled_count,
             max_seats, seats_taken, has_assessment, price, currency, application_deadline
      FROM launchpad_listings WHERE listing_id = ${listingId}
    `;
      if (!listing || !listing.isActive)
        throw new AppError("Launchpad not found.", ERROR_CODES.NOT_FOUND, 404);

      const deadline = listing.applicationDeadline;
      if (deadline && new Date(deadline) < new Date())
        throw new AppError(
          "Application deadline has passed.",
          ERROR_CODES.FORBIDDEN,
          403,
        );

      const maxSeats = listing.maxSeats || listing.seats || 999;
      const taken = listing.seatsTaken || listing.enrolledCount || 0;
      if (taken >= maxSeats)
        throw new AppError("No seats available.", ERROR_CODES.CONFLICT, 409);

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

      let discountPct = 0;
      if (discountCode) {
        const [coupon] = await fastify.sql`
        SELECT coupon_id, discount_pct FROM coupon_codes
        WHERE code = ${discountCode.toUpperCase()}
          AND (listing_id = ${listingId} OR listing_id IS NULL)
          AND is_active = true
          AND (valid_until IS NULL OR valid_until > NOW())
          AND (max_uses IS NULL OR used_count < max_uses)
      `;
        if (coupon) {
          discountPct = coupon.discountPct;
          await fastify.sql`UPDATE coupon_codes SET used_count = used_count + 1 WHERE coupon_id = ${coupon.couponId}`;
        }
      }

      const finalPrice = Number(listing.price) * (1 - discountPct / 100);

      const [app] = await fastify.sql`
      INSERT INTO launchpad_applications
        (listing_id, user_id, school_name, discount_code, discount_pct, status, applied_at)
      VALUES (
        ${listingId}, ${userId}, ${null},
        ${discountCode || null}, ${discountPct},
        ${listing.hasAssessment ? "pending" : "pending"},
        NOW()
      )
      RETURNING application_id, status
    `;

      reply.code(201).send({
        data: { ...app, finalPrice, currency: listing.currency },
        message: listing.hasAssessment
          ? "Application submitted. Complete the assessment to proceed."
          : "Application submitted. Proceed to payment.",
      });
    },
  );

  fastify.get("/launchpads/:listingId/coupon/:code", async (request, reply) => {
    const [coupon] = await fastify.sql`
      SELECT coupon_id, discount_pct FROM coupon_codes
      WHERE code = ${request.params.code.toUpperCase()}
        AND (listing_id = ${request.params.listingId} OR listing_id IS NULL)
        AND is_active = true
        AND (valid_until IS NULL OR valid_until > NOW())
        AND (max_uses IS NULL OR used_count < max_uses)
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
