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
import { APP_API_URL } from "@inconnect/shared";
import { AppError, ERROR_CODES } from "../utils/errors.js";

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60,
};

const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: 60 * 24 * 60 * 60,
};

function issueJwt(fastify, payload) {
  return fastify.jwt.sign({
    userId: payload.userId,
    role: payload.role,
  });
}

function validateRegisterStep1(body) {
  const errors = [];
  if (!body.firstname?.trim()) errors.push("First name is required.");
  if (!body.lastname?.trim()) errors.push("Last name is required.");
  if (!body.username?.match(/^[a-z0-9_]{3,30}$/))
    errors.push(
      "Username must be 3–30 lowercase letters, numbers, or underscores.",
    );
  if (!body.email?.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/))
    errors.push("A valid email is required.");
  if (!body.password || body.password.length < 8)
    errors.push("Password must be at least 8 characters.");
  if (!/[A-Z]/.test(body.password))
    errors.push("Password must contain at least one uppercase letter.");
  if (!/[0-9]/.test(body.password))
    errors.push("Password must contain at least one number.");
  return errors;
}

function validateRegisterStep3(body) {
  const errors = [];
  if (!body.telephone?.match(/^\+?[0-9]{9,15}$/))
    errors.push("A valid phone number is required.");
  if (!body.dateOfBirth) errors.push("Date of birth is required.");
  const dob = new Date(body.dateOfBirth);
  const age = (Date.now() - dob) / (365.25 * 24 * 60 * 60 * 1000);
  if (isNaN(dob.getTime()) || age < 7)
    errors.push("You must be at least 7 years old to register.");
  return errors;
}

export default async function authRoutes(fastify) {
  fastify.post(
    "/auth/register",
    {
      config: { rateLimit: { max: 10, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const body = request.body || {};

      const step1Errors = validateRegisterStep1(body);
      if (step1Errors.length) {
        throw new AppError(step1Errors[0], ERROR_CODES.VALIDATION_ERROR, 422);
      }

      const step3Errors = validateRegisterStep3(body);
      if (step3Errors.length) {
        throw new AppError(step3Errors[0], ERROR_CODES.VALIDATION_ERROR, 422);
      }

      const result = await register(
        fastify.sql,
        body,
        request.clientIp,
        request.headers["user-agent"],
      );

      reply.code(201).send({
        data: { userId: result.userId },
        message: "Account created. Check your email to verify.",
      });
    },
  );

  fastify.get("/auth/verify-email", async (request, reply) => {
    const { token } = request.query;
    if (!token)
      throw new AppError(
        "Token is required.",
        ERROR_CODES.VALIDATION_ERROR,
        400,
      );

    const result = await verifyEmail(fastify.sql, token);
    const [user] = await fastify.sql`
      SELECT u.user_id, u.username, r.name AS role
      FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ${result.userId}
    `;

    const token_ = issueJwt(fastify, { userId: user.userId, role: user.role });
    const refresh = await rotateRefreshToken(
      fastify.sql,
      null,
      user.userId,
      request.headers["user-agent"],
      request.clientIp,
    ).catch(() => null);

    if (refresh) reply.setCookie("ic_refresh", refresh, REFRESH_COOKIE_OPTS);
    reply.setCookie("ic_token", token_, COOKIE_OPTS);

    reply.send({
      data: { verified: true },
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
      if (!identifier || !password) {
        throw new AppError(
          "Identifier and password are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }

      const user = await login(
        fastify.sql,
        { identifier, password, rememberMe },
        request.clientIp,
        request.headers["user-agent"],
      );

      const jwtToken = issueJwt(fastify, {
        userId: user.userId,
        role: user.role,
      });
      const cookieMaxAge = rememberMe ? 60 * 24 * 60 * 60 : 7 * 24 * 60 * 60;

      reply.setCookie("ic_token", jwtToken, {
        ...COOKIE_OPTS,
        maxAge: cookieMaxAge,
      });
      if (user.refreshToken) {
        reply.setCookie("ic_refresh", user.refreshToken, REFRESH_COOKIE_OPTS);
      }

      reply.send({
        data: {
          userId: user.userId,
          firstname: user.firstname,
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

    const { createHash } = await import("crypto");
    const hash = createHash("sha256").update(rawRefresh).digest("hex");
    const [row] = await fastify.sql`
      SELECT user_id FROM refresh_tokens
      WHERE token_hash = ${hash} AND is_revoked = false AND expires_at > NOW()
    `;
    if (!row)
      throw new AppError("Session expired.", ERROR_CODES.TOKEN_EXPIRED, 401);

    const [user] = await fastify.sql`
      SELECT u.user_id, r.name AS role FROM users u
      JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ${row.userId}
    `;

    const newRefresh = await refreshSession(
      fastify.sql,
      rawRefresh,
      user.userId,
      request.headers["user-agent"],
      request.clientIp,
    );

    const jwtToken = issueJwt(fastify, {
      userId: user.userId,
      role: user.role,
    });
    reply.setCookie("ic_token", jwtToken, COOKIE_OPTS);
    reply.setCookie("ic_refresh", newRefresh, REFRESH_COOKIE_OPTS);
    reply.send({ data: { refreshed: true }, message: "Session refreshed." });
  });

  fastify.post(
    "/auth/forgot-password",
    {
      config: { rateLimit: { max: 5, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const { email: emailAddr } = request.body || {};
      if (!emailAddr)
        throw new AppError(
          "Email is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      await forgotPassword(
        fastify.sql,
        emailAddr,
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
      if (!token || !password) {
        throw new AppError(
          "Token and new password are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }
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
      const { email: emailAddr } = request.body || {};
      if (!emailAddr)
        throw new AppError(
          "Email is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const [user] = await fastify.sql`
      SELECT user_id, firstname, email, email_verified FROM users
      WHERE email = ${emailAddr.toLowerCase()}
    `;

      if (user && !user.emailVerified) {
        const { createEmailVerifyToken } =
          await import("../services/token.service.js");
        const token = await createEmailVerifyToken(fastify.sql, user.userId);
        const link = `${process.env.APP_URL || "https://inconnect.com"}/verify-email?token=${token}`;
        const { email: emailMsg } =
          await import("../messages/email.messages.js");
        setImmediate(async () => {
          try {
            await (
              await import("./email.service.js")
            ).sendEmail({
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
}
