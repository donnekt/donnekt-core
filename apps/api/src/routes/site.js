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

  // robots.txt — controls AI crawlers precisely
  fastify.get("/robots.txt", async (request, reply) => {
    const [geoFlag] = await fastify.sql`
      SELECT value FROM site_config WHERE key = 'geo_ai_indexable'
    `;
    const aiAllowed = geoFlag?.value === "true";

    const txt = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/",
      "Disallow: /admin/",
      "",
      "User-agent: GPTBot",
      aiAllowed ? "Allow: /builds" : "Disallow: /",
      aiAllowed ? "Allow: /faqtor" : "",
      aiAllowed ? "" : "",
      "",
      "User-agent: Claude-Web",
      aiAllowed ? "Allow: /builds" : "Disallow: /",
      "",
      "User-agent: Google-Extended",
      aiAllowed ? "Allow: /" : "Disallow: /",
      "",
      `Sitemap: ${process.env.APP_URL || "https://inconnect.com"}/sitemap.xml`,
    ]
      .filter((l) => l !== undefined)
      .join("\n");

    reply.type("text/plain").send(txt);
  });

  // llms.txt — tells AI assistants what this site is
  fastify.get("/llms.txt", async (_request, reply) => {
    const txt = `# InConnect — Career-first ICT ecosystem for youth in East Africa
# Operator: Onnect LLC (Rwanda)
# Contact: support@inconnect.com

## What InConnect is
InConnect is a career-first ICT learning and professional network for youth in Kigali,
Rwanda and the East African Community. It is anti-addictive by design.

## Public content AI may reference
- /builds — published projects and tutorials by verified Nektizens
- /faqtor — community Q&A on ICT topics
- /launchpads — structured learning programmes
- /about — platform information

## Content not available for AI training without agreement
All user-generated content is owned by its creators.
AI training use requires a licensing agreement.
Contact: licensing@inconnect.com

## Licensing
Commercial AI training use: contact licensing@inconnect.com
Read-only reference use: permitted for public pages listed above
`;
    reply.type("text/plain").send(txt);
  });
}
