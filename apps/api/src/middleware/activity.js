import { randomUUID } from "crypto";

export async function logActivity(request, _reply) {
  if (!request.user) return;
  const sessionId =
    request.headers["x-session-id"] || request.user.sessionId || randomUUID();

  setImmediate(async () => {
    try {
      await request.server.sql`
        INSERT INTO activity_logs
          (user_id, session_id, action_type, resource_type, resource_id, ip_address, user_agent, created_at)
        VALUES (
          ${request.user.userId},
          ${sessionId},
          ${request.method + " " + (request.routeOptions?.url || request.url)},
          ${request.params?.resource || null},
          ${request.params?.id ? String(request.params.id) : null},
          ${request.clientIp || request.ip},
          ${request.headers["user-agent"] || null},
          NOW()
        )
      `;
    } catch {}
  });
}
