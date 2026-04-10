import cors from "@fastify/cors";

async function corsPlugin(fastify) {
  const allowed = [
    process.env.APP_URL || "https://inconnect.com",
    process.env.APP_CENTRAL_URL || "https://central.inconnect.com",
  ];
  if (process.env.NODE_ENV === "development") {
    allowed.push("http://localhost:5173", "http://localhost:4173");
  }
  await fastify.register(cors, {
    origin(origin, cb) {
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"), false);
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });
}

corsPlugin[Symbol.for("skip-override")] = true;
corsPlugin[Symbol.for("fastify.display-name")] = "cors";

export default corsPlugin;
