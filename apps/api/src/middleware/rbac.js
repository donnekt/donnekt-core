import { ROLES } from "@inconnect/shared";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export function requireRole(...allowed) {
  return async (request, reply) => {
    await request.server.authenticate(request, reply);
    if (!allowed.includes(request.user?.role)) {
      throw new AppError(
        "You do not have permission to do this.",
        ERROR_CODES.FORBIDDEN,
        403,
      );
    }
  };
}

export const adminOnly = requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN);
