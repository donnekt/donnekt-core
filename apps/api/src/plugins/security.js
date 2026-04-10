import helmet from "@fastify/helmet";

async function securityPlugin(fastify) {
  await fastify.register(helmet, { contentSecurityPolicy: false });

  fastify.addHook("onRequest", async (request) => {
    const xff = request.headers["x-forwarded-for"];
    const via = request.headers["via"];
    const xrh = request.headers["x-real-ip"];
    request.clientIp = xrh || (xff ? xff.split(",")[0].trim() : request.ip);
    request.proxyDetected = !!(xff && xff.includes(",")) || !!via;
    request.vpnDetected = false;
    request.torDetected = false;
  });
}

securityPlugin[Symbol.for("skip-override")] = true;
securityPlugin[Symbol.for("fastify.display-name")] = "security";

export default securityPlugin;
