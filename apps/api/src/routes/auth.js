import {
  register,
  verifyEmail,
  login,
  logout,
  forgotPassword,
  resetPassword,
  refreshSession,
} from "../services/auth.service.js";
import { rotateRefreshToken } from "../services/token.service.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

const isDev = process.env.NODE_ENV !== "production";

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 14 * 24 * 60 * 60, // 14 days default
};

const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: 60 * 24 * 60 * 60,
};

function issueJwt(fastify, payload) {
  return fastify.jwt.sign({ userId: payload.userId, role: payload.role });
}

function validateStep1(body) {
  const e = [];
  if (!body.firstname?.trim()) e.push("First name is required.");
  if (!body.lastname?.trim()) e.push("Last name is required.");
  if (!body.username?.match(/^[a-z0-9_]{3,30}$/))
    e.push("Username must be 3–30 lowercase letters, numbers, or underscores.");
  if (!body.email?.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
    e.push("A valid email is required.");
  if (!body.password || body.password.length < 8)
    e.push("Password must be at least 8 characters.");
  if (!/[A-Z]/.test(body.password || ""))
    e.push("Password must contain at least one uppercase letter.");
  if (!/[0-9]/.test(body.password || ""))
    e.push("Password must contain at least one number.");
  return e;
}

function validateStep3(body) {
  const e = [];
  if (!body.telephone?.match(/^\+?[0-9]{9,15}$/))
    e.push("A valid phone number is required.");
  if (!body.dateOfBirth) e.push("Date of birth is required.");
  else {
    const age =
      (Date.now() - new Date(body.dateOfBirth)) /
      (365.25 * 24 * 60 * 60 * 1000);
    if (isNaN(age) || age < 7) e.push("You must be at least 7 years old.");
  }
  return e;
}

export default async function authRoutes(fastify) {
  fastify.post(
    "/auth/register",
    {
      config: { rateLimit: { max: 10, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const body = request.body || {};

      const errs = [...validateStep1(body), ...validateStep3(body)];
      if (errs.length)
        throw new AppError(errs[0], ERROR_CODES.VALIDATION_ERROR, 422);

      const result = await register(
        fastify.sql,
        body,
        request.clientIp,
        request.headers["user-agent"],
      );

      reply.code(201).send({
        data: { userId: result.userId },
        message:
          "Account created. Check your email to verify before logging in.",
      });
    },
  );

  fastify.get("/auth/verify-email", async (request, reply) => {
    const { token } = request.query || {};
    if (!token)
      throw new AppError(
        "Token is required.",
        ERROR_CODES.VALIDATION_ERROR,
        400,
      );

    const result = await verifyEmail(fastify.sql, token);

    const [user] = await fastify.sql`
      SELECT u.user_id, u.username, u.firstname, r.name AS role
      FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ${result.userId}
    `;

    const jwt = issueJwt(fastify, { userId: user.userId, role: user.role });
    const refresh = await createRefreshToken(
      fastify.sql,
      user.userId,
      request.headers["user-agent"],
      request.clientIp,
    );

    reply.setCookie("ic_token", jwt, COOKIE_OPTS);
    reply.setCookie("ic_refresh", refresh, REFRESH_COOKIE_OPTS);
    reply.send({
      data: { verified: true, firstname: user.firstname },
      message: "Email verified. Welcome to InConnect.",
    });
  });

  fastify.post(
    "/auth/login",
    {
      config: { rateLimit: { max: 10, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const { identifier, password, rememberMe } = request.body || {};
      if (!identifier?.trim() || !password) {
        throw new AppError(
          "Email/username and password are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }

      const user = await login(
        fastify.sql,
        { identifier: identifier.trim(), password, rememberMe },
        request.clientIp,
        request.headers["user-agent"],
      );

      const maxAge =
        rememberMe === false ? 7 * 24 * 60 * 60 : 14 * 24 * 60 * 60;
      const jwt = issueJwt(fastify, { userId: user.userId, role: user.role });

      reply.setCookie("ic_token", jwt, { ...COOKIE_OPTS, maxAge });
      reply.setCookie("ic_refresh", user.refreshToken, REFRESH_COOKIE_OPTS);

      reply.send({
        data: {
          userId: user.userId,
          firstname: user.firstname,
          lastname: user.lastname,
          username: user.username,
          role: user.role,
        },
        message: `Welcome back, ${user.firstname}.`,
      });
    },
  );

  fastify.post(
    "/auth/logout",
    {
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const refresh = request.cookies?.ic_refresh;
      await logout(fastify.sql, request.user.userId, refresh);
      reply.clearCookie("ic_token", { path: "/" });
      reply.clearCookie("ic_refresh", { path: "/api/v1/auth" });
      reply.send({ data: null, message: "Logged out." });
    },
  );

  fastify.post("/auth/refresh", async (request, reply) => {
    const rawRefresh = request.cookies?.ic_refresh;
    if (!rawRefresh)
      throw new AppError("No refresh token.", ERROR_CODES.UNAUTHORIZED, 401);

    const { hashTokenForStorage } =
      await import("../services/token.service.js");
    const hash = hashTokenForStorage(rawRefresh);

    const [row] = await fastify.sql`
      SELECT user_id FROM refresh_tokens
      WHERE token_hash = ${hash} AND is_revoked = false AND expires_at > NOW()
    `;
    if (!row)
      throw new AppError(
        "Session expired. Please log in again.",
        ERROR_CODES.TOKEN_EXPIRED,
        401,
      );

    const [user] = await fastify.sql`
      SELECT u.user_id, r.name AS role FROM users u
      JOIN roles r ON r.role_id = u.role_id WHERE u.user_id = ${row.userId}
    `;

    const newRefresh = await refreshSession(
      fastify.sql,
      rawRefresh,
      user.userId,
      request.headers["user-agent"],
      request.clientIp,
    );

    const jwt = issueJwt(fastify, { userId: user.userId, role: user.role });
    reply.setCookie("ic_token", jwt, COOKIE_OPTS);
    reply.setCookie("ic_refresh", newRefresh, REFRESH_COOKIE_OPTS);
    reply.send({ data: { refreshed: true }, message: "Session refreshed." });
  });

  fastify.post(
    "/auth/forgot-password",
    {
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const { email } = request.body || {};
      if (!email?.trim())
        throw new AppError(
          "Email is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      await forgotPassword(
        fastify.sql,
        email,
        request.clientIp,
        request.headers["user-agent"],
      );
      reply.send({
        data: null,
        message:
          "If an account exists for this email, a reset link has been sent.",
      });
    },
  );

  fastify.post(
    "/auth/reset-password",
    {
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const { token, password } = request.body || {};
      if (!token || !password)
        throw new AppError(
          "Token and new password are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      if (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        throw new AppError(
          "Password must be 8+ characters with at least one uppercase letter and one number.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }
      await resetPassword(
        fastify.sql,
        token,
        password,
        request.clientIp,
        request.headers["user-agent"],
      );
      reply.send({
        data: null,
        message: "Password updated. You can now log in.",
      });
    },
  );

  fastify.post(
    "/auth/resend-verification",
    {
      config: { rateLimit: { max: 3, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const { email } = request.body || {};
      if (!email?.trim())
        throw new AppError(
          "Email is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const [user] = await fastify.sql`
      SELECT user_id, firstname, email, email_verified FROM users
      WHERE email = ${email.toLowerCase().trim()}
    `;
      if (user && !user.emailVerified) {
        const { createEmailVerifyToken } =
          await import("../services/token.service.js");
        const { sendEmail } = await import("../services/email.service.js");
        const { email: emailMsg } =
          await import("../messages/email.messages.js");
        const tok = await createEmailVerifyToken(fastify.sql, user.userId);
        const link = `${process.env.APP_URL || "https://inconnect.com"}/verify-email?token=${tok}`;
        setImmediate(async () => {
          try {
            await sendEmail({
              to: user.email,
              subject: emailMsg.verifySubject(),
              html: emailMsg.verifyHtml(user.firstname, link),
            });
          } catch {}
        });
      }
      reply.send({
        data: null,
        message:
          "If your email is pending verification, a new link has been sent.",
      });
    },
  );

  if (isDev) {
    fastify.get("/auth/dev-verify/:email", async (request, reply) => {
      const [user] = await fastify.sql`
        SELECT user_id FROM users WHERE email = ${request.params.email}
      `;
      if (!user)
        return reply
          .code(404)
          .send({ error: true, message: "User not found." });
      await fastify.sql`
        UPDATE users SET email_verified = true, account_status = 'active' WHERE user_id = ${user.userId}
      `;
      await fastify.sql`DELETE FROM email_verify_tokens WHERE user_id = ${user.userId}`;
      reply.send({ data: null, message: "Email verified (dev only)." });
    });
  }
}

async function createRefreshToken(sql, userId, userAgent, ipAddress) {
  const { createRefreshToken: _create } =
    await import("../services/token.service.js");
  return _create(sql, userId, userAgent, ipAddress);
}
