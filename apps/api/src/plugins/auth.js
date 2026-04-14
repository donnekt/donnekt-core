import jwtPkg from "@fastify/jwt";

async function authPlugin(fastify) {
  await fastify.register(jwtPkg, {
    secret: process.env.JWT_SECRET,
    cookie: { cookieName: "ic_token", signed: false },
    sign: { expiresIn: process.env.JWT_EXPIRE || "7d" },
  });

  fastify.decorate("authenticate", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      reply.code(401).send({
        error: true,
        message: "Authentication required.",
        code: "UNAUTHORIZED",
      });
    }
  });
}

authPlugin[Symbol.for("skip-override")] = true;
authPlugin[Symbol.for("fastify.display-name")] = "auth";
export default authPlugin;
