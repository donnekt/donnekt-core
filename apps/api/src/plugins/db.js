import postgres from "postgres";

async function dbPlugin(fastify) {
  const sql = postgres({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || "nekt_vault",
    username: process.env.DB_USER || "nekt_keeper",
    password: process.env.DB_PASS,
    max: 10,
    idle_timeout: 30,
    connect_timeout: 10,
    transform: postgres.camel,
  });

  try {
    await sql`SELECT 1`;
    fastify.log.info("Database connected — nekt_vault");
  } catch (err) {
    fastify.log.error({ err }, "Database connection failed");
    process.exit(1);
  }

  fastify.decorate("sql", sql);
  fastify.addHook("onClose", async () => {
    await sql.end();
  });
}

// Replaces fastify-plugin to avoid version conflicts
dbPlugin[Symbol.for("skip-override")] = true;
dbPlugin[Symbol.for("fastify.display-name")] = "db";

export default dbPlugin;
