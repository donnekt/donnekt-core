export default async function siteRoutes(fastify) {
  fastify.get("/site/announcements", async (_request, reply) => {
    const [row] = await fastify.sql`
      SELECT announcement_id, message, link_text, link_url, bg_color
      FROM site_announcements
      WHERE is_active = true AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at DESC
      LIMIT 1
    `;
    reply.send({ data: row || null });
  });

  fastify.get("/site/carousel", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT item_id, slot_order, title, subtitle, cta_text, cta_url, image_path
      FROM homepage_carousel
      WHERE is_active = true
      ORDER BY slot_order ASC
    `;
    reply.send({ data: rows });
  });

  fastify.get("/site/marks", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT mark_id, author_name, author_role, author_cohort, quote, display_order
      FROM marks
      WHERE is_approved = true AND is_featured = true
      ORDER BY display_order ASC, created_at DESC
      LIMIT 12
    `;
    reply.send({ data: rows });
  });

  fastify.get("/site/pursuits", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT pursuit_id, name, slug, description, layout
      FROM pursuits WHERE is_active = true ORDER BY pursuit_id ASC
    `;
    reply.send({ data: rows });
  });

  fastify.get("/site/config", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT key, value FROM site_config WHERE is_public = true
    `;
    const config = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    reply.send({ data: config });
  });

  // Added new:
  fastify.get("/site/bulletins", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT bulletin_id, title, body, published_at
      FROM bulletins
      WHERE is_public = true AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY published_at DESC LIMIT 20
    `;
    reply.send({ data: rows });
  });

  fastify.get("/site/insights", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT insight_id, title, slug, excerpt, published_at
      FROM insights
      WHERE is_published = true
      ORDER BY published_at DESC LIMIT 20
    `;
    reply.send({ data: rows });
  });

  fastify.get("/site/nationalities", async (_request, reply) => {
    const rows = await fastify.sql`
      SELECT nationality_id AS id, code, name FROM nationality WHERE is_active = true ORDER BY name ASC
    `;
    reply.send({ data: rows });
  });
}
