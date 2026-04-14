import { hashPassword, verifyPassword } from "../utils/hash.js";
import { generateDisplayUid } from "../utils/uid.js";
import {
  createEmailVerifyToken,
  createPasswordResetToken,
  createRefreshToken,
  revokeAllRefreshTokens,
} from "./token.service.js";
import { sendEmail } from "./email.service.js";
import { logConsent, logSecurityEvent } from "./audit.service.js";
import { email } from "../messages/email.messages.js";
import { APP_URL, ACCOUNT_STATUS } from "@inconnect/shared";
import { AppError, ERROR_CODES } from "../utils/errors.js";

const MAX_ATTEMPTS = 10;
const LOCKOUT_WINDOW = 15 * 60 * 1000;

async function checkLockout(sql, identifier) {
  const since = new Date(Date.now() - LOCKOUT_WINDOW);
  const [row] = await sql`
    SELECT COUNT(*)::int AS cnt FROM login_attempts
    WHERE identifier = ${identifier} AND attempted_at > ${since} AND success = false
  `;
  return row.cnt >= MAX_ATTEMPTS;
}

async function recordAttempt(sql, identifier, success, ipAddress) {
  await sql`
    INSERT INTO login_attempts (identifier, success, ip_address, attempted_at)
    VALUES (${identifier}, ${success}, ${ipAddress || null}, NOW())
  `;
}

export async function register(sql, payload, ipAddress, userAgent) {
  const {
    firstname,
    lastname,
    username,
    email: emailAddr,
    password,
    primaryPursuitId,
    telephone,
    dateOfBirth,
    aiTrainingConsent,
    gender,
    nationality,
    city,
  } = payload;

  const [existing] = await sql`
    SELECT user_id FROM users
    WHERE email    = ${emailAddr.toLowerCase().trim()}
       OR username = ${username.toLowerCase().trim()}
  `;
  if (existing)
    throw new AppError(
      "This email or username is already taken.",
      ERROR_CODES.CONFLICT,
      409,
    );

  const passwordHash = await hashPassword(password);
  const displayUid = generateDisplayUid();
  let userId;

  await sql.begin(async (tx) => {
    const [user] = await tx`
      INSERT INTO users (
        firstname, lastname, username, email,
        telephone, date_of_birth, gender, password_hash, role_id,
        primary_pursuit_id, nationality_id, niche_selected,
        account_status, email_verified, created_at, updated_at
      ) VALUES (
        ${firstname.trim()},
        ${lastname.trim()},
        ${username.toLowerCase().trim()},
        ${emailAddr.toLowerCase().trim()},
        ${telephone || null},
        ${dateOfBirth || null},
        ${gender || null},
        ${passwordHash},
        1,
        ${primaryPursuitId ? Number(primaryPursuitId) : null},
        ${nationality ? Number(nationality) : 1},
        ${!!primaryPursuitId},
        'pending_verify', false, NOW(), NOW()
      )
      RETURNING user_id
    `;
    userId = user.userId;

    await tx`
      INSERT INTO user_identity (user_id, display_uid, is_verified)
      VALUES (${userId}, ${displayUid}, false)
      ON CONFLICT (user_id) DO NOTHING
    `;
    await tx`
      INSERT INTO user_profile (user_id, city, created_at, updated_at)
      VALUES (${userId}, ${city || null}, NOW(), NOW())
      ON CONFLICT (user_id) DO NOTHING
    `;
    await tx`
      INSERT INTO user_liquidity (user_id)
      VALUES (${userId})
      ON CONFLICT (user_id) DO NOTHING
    `;
    await tx`
      INSERT INTO user_controls (user_id, ai_training_consent, created_at, updated_at)
      VALUES (${userId}, ${aiTrainingConsent === true}, NOW(), NOW())
      ON CONFLICT (user_id) DO NOTHING
    `;
    await tx`
      INSERT INTO user_engagement_scores (user_id)
      VALUES (${userId})
      ON CONFLICT (user_id) DO NOTHING
    `;
  });

  const verifyToken = await createEmailVerifyToken(sql, userId);
  const appUrl = process.env.APP_URL || "http://localhost:5173";
  const verifyLink = `${appUrl}/verify-email?token=${verifyToken}`;

  setImmediate(async () => {
    try {
      await sendEmail({
        to: emailAddr.toLowerCase().trim(),
        subject: email.verifySubject(),
        html: email.verifyHtml(firstname.trim(), verifyLink),
      });
    } catch {}
    try {
      await logConsent(sql, {
        userId,
        consentType: "terms",
        action: "granted",
        version: "1.0",
        ipAddress,
        userAgent,
      });
      await logConsent(sql, {
        userId,
        consentType: "privacy_policy",
        action: "granted",
        version: "1.0",
        ipAddress,
        userAgent,
      });
      if (aiTrainingConsent) {
        await logConsent(sql, {
          userId,
          consentType: "ai_training",
          action: "granted",
          version: "1.0",
          ipAddress,
          userAgent,
        });
      }
      await logSecurityEvent(sql, {
        userId,
        eventType: "registration",
        ipAddress,
        userAgent,
        riskLevel: "low",
      });
    } catch {}
  });

  return {
    userId,
    email: emailAddr.toLowerCase().trim(),
    status: "pending_verify",
  };
}

export async function verifyEmail(sql, token) {
  const [row] = await sql`
    SELECT t.user_id, t.expires_at, u.firstname, u.email
    FROM email_verify_tokens t
    JOIN users u ON u.user_id = t.user_id
    WHERE t.token = ${token} AND t.used = false
  `;
  if (!row)
    throw new AppError(
      "Invalid or expired verification link.",
      ERROR_CODES.TOKEN_INVALID,
      400,
    );
  if (new Date(row.expiresAt) < new Date()) {
    throw new AppError(
      "This verification link has expired. Request a new one.",
      ERROR_CODES.TOKEN_EXPIRED,
      400,
    );
  }

  await sql`
    UPDATE users
    SET email_verified = true, account_status = 'active', updated_at = NOW()
    WHERE user_id = ${row.userId}
  `;
  await sql`
    UPDATE email_verify_tokens SET used = true WHERE user_id = ${row.userId}
  `;

  setImmediate(async () => {
    try {
      await sendEmail({
        to: row.email,
        subject: email.welcomeSubject(),
        html: email.welcomeHtml(row.firstname),
      });
    } catch {}
  });

  return { userId: row.userId, firstname: row.firstname };
}

export async function login(
  sql,
  { identifier, password: plain, rememberMe },
  ipAddress,
  userAgent,
) {
  const isEmail = identifier.includes("@");
  const locked = await checkLockout(sql, identifier.toLowerCase());

  if (locked)
    throw new AppError(
      "Account temporarily locked. Try again in 30 minutes.",
      ERROR_CODES.ACCOUNT_LOCKED,
      429,
    );

  const [user] = await sql`
    SELECT u.user_id, u.firstname, u.lastname, u.username, u.email,
           u.password_hash, u.account_status, u.email_verified,
           r.name AS role
    FROM users u
    JOIN roles r ON r.role_id = u.role_id
    WHERE ${
      isEmail
        ? sql`u.email = ${identifier.toLowerCase()}`
        : sql`u.username = ${identifier.toLowerCase()}`
    }
  `;

  if (!user) {
    await recordAttempt(sql, identifier.toLowerCase(), false, ipAddress);
    throw new AppError("Invalid credentials.", ERROR_CODES.UNAUTHORIZED, 401);
  }

  if (user.accountStatus === ACCOUNT_STATUS.BANNED)
    throw new AppError(
      "This account has been banned.",
      ERROR_CODES.FORBIDDEN,
      403,
    );
  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED)
    throw new AppError(
      "This account is suspended.",
      ERROR_CODES.FORBIDDEN,
      403,
    );

  const valid = await verifyPassword(plain, user.passwordHash);
  if (!valid) {
    await recordAttempt(sql, identifier.toLowerCase(), false, ipAddress);

    const [{ cnt }] = await sql`
      SELECT COUNT(*)::int AS cnt FROM login_attempts
      WHERE identifier = ${identifier.toLowerCase()}
        AND attempted_at > ${new Date(Date.now() - LOCKOUT_WINDOW)}
        AND success = false
    `;
    if (cnt >= MAX_ATTEMPTS) {
      await logSecurityEvent(sql, {
        userId: user.userId,
        eventType: "account_lockout",
        ipAddress,
        userAgent,
        riskLevel: "high",
        flagged: true,
      });
      setImmediate(async () => {
        try {
          const { email: emailMsg } =
            await import("../messages/email.messages.js");
          await sendEmail({
            to: user.email,
            subject: emailMsg.lockoutSubject(),
            html: emailMsg.lockoutHtml(user.firstname),
          });
        } catch {}
      });
    }
    throw new AppError("Invalid credentials.", ERROR_CODES.UNAUTHORIZED, 401);
  }

  if (!user.emailVerified) {
    throw new AppError(
      "Please verify your email before logging in. Check your inbox or request a new link.",
      ERROR_CODES.FORBIDDEN,
      403,
    );
  }

  await recordAttempt(sql, identifier.toLowerCase(), true, ipAddress);

  const refreshToken = await createRefreshToken(
    sql,
    user.userId,
    userAgent,
    ipAddress,
  );

  await logSecurityEvent(sql, {
    userId: user.userId,
    eventType: "login_success",
    ipAddress,
    userAgent,
    riskLevel: "low",
  });

  return {
    userId: user.userId,
    firstname: user.firstname,
    lastname: user.lastname,
    username: user.username,
    email: user.email,
    role: user.role,
    refreshToken,
  };
}

export async function logout(sql, userId, rawRefreshToken) {
  if (rawRefreshToken) {
    const { hashTokenForStorage } = await import("./token.service.js");
    const hash = hashTokenForStorage(rawRefreshToken);
    await sql`UPDATE refresh_tokens SET is_revoked = true WHERE token_hash = ${hash}`;
  }
  return true;
}

export async function refreshSession(
  sql,
  rawRefreshToken,
  userId,
  userAgent,
  ipAddress,
) {
  const { rotateRefreshToken } = await import("./token.service.js");
  const newRaw = await rotateRefreshToken(
    sql,
    rawRefreshToken,
    userId,
    userAgent,
    ipAddress,
  );
  if (!newRaw)
    throw new AppError(
      "Session expired. Please log in again.",
      ERROR_CODES.TOKEN_EXPIRED,
      401,
    );
  return newRaw;
}

export async function forgotPassword(sql, emailAddr, ipAddress, userAgent) {
  const [user] = await sql`
    SELECT user_id, firstname, email FROM users
    WHERE email = ${emailAddr.toLowerCase().trim()} AND account_status != 'banned'
  `;
  if (!user) return;

  const token = await createPasswordResetToken(sql, user.userId);
  const appUrl = process.env.APP_URL || "http://localhost:5173";
  const resetLink = `${appUrl}/reset-password?token=${token}`;

  setImmediate(async () => {
    try {
      await sendEmail({
        to: user.email,
        subject: email.resetSubject(),
        html: email.resetHtml(user.firstname, resetLink),
      });
    } catch {}
  });

  await logSecurityEvent(sql, {
    userId: user.userId,
    eventType: "password_reset_request",
    ipAddress,
    userAgent,
    riskLevel: "low",
  });
}

export async function resetPassword(
  sql,
  token,
  newPassword,
  ipAddress,
  userAgent,
) {
  const [row] = await sql`
    SELECT user_id, expires_at, used FROM password_reset_tokens WHERE token = ${token}
  `;
  if (!row || row.used)
    throw new AppError(
      "Invalid or already-used reset link.",
      ERROR_CODES.TOKEN_INVALID,
      400,
    );
  if (new Date(row.expiresAt) < new Date())
    throw new AppError(
      "This reset link has expired.",
      ERROR_CODES.TOKEN_EXPIRED,
      400,
    );

  const hashed = await hashPassword(newPassword);
  await sql`UPDATE users SET password_hash = ${hashed}, updated_at = NOW() WHERE user_id = ${row.userId}`;
  await sql`UPDATE password_reset_tokens SET used = true WHERE token = ${token}`;
  await revokeAllRefreshTokens(sql, row.userId);

  await logSecurityEvent(sql, {
    userId: row.userId,
    eventType: "password_reset_complete",
    ipAddress,
    userAgent,
    riskLevel: "medium",
  });
  return true;
}
