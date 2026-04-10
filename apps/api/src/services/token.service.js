import { generateToken } from "../utils/uid.js";
import { createHash } from "crypto";

export function hashTokenForStorage(raw) {
  return createHash("sha256").update(raw).digest("hex");
}

export async function createEmailVerifyToken(sql, userId) {
  const token = generateToken(32);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await sql`
    INSERT INTO email_verify_tokens (user_id, token, expires_at, created_at)
    VALUES (${userId}, ${token}, ${expiresAt}, NOW())
    ON CONFLICT (user_id) DO UPDATE
      SET token = EXCLUDED.token, expires_at = EXCLUDED.expires_at, created_at = NOW()
  `;
  return token;
}

export async function createPasswordResetToken(sql, userId) {
  const token = generateToken(32);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await sql`
    INSERT INTO password_reset_tokens (user_id, token, expires_at, used, created_at)
    VALUES (${userId}, ${token}, ${expiresAt}, false, NOW())
    ON CONFLICT (user_id) DO UPDATE
      SET token = EXCLUDED.token, expires_at = EXCLUDED.expires_at,
          used = false, created_at = NOW()
  `;
  return token;
}

export async function createRefreshToken(sql, userId, userAgent, ipAddress) {
  const raw = generateToken(48);
  const hash = hashTokenForStorage(raw);
  const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

  await sql`
    INSERT INTO refresh_tokens (user_id, token_hash, user_agent, ip_address, expires_at, created_at)
    VALUES (${userId}, ${hash}, ${userAgent || null}, ${ipAddress || null}, ${expiresAt}, NOW())
  `;
  return raw;
}

export async function rotateRefreshToken(
  sql,
  oldRaw,
  userId,
  userAgent,
  ipAddress,
) {
  const oldHash = hashTokenForStorage(oldRaw);

  const [existing] = await sql`
    SELECT token_id, expires_at, is_revoked
    FROM refresh_tokens
    WHERE token_hash = ${oldHash} AND user_id = ${userId}
  `;

  if (
    !existing ||
    existing.isRevoked ||
    new Date(existing.expiresAt) < new Date()
  ) {
    await sql`UPDATE refresh_tokens SET is_revoked = true WHERE user_id = ${userId}`;
    return null;
  }

  await sql`UPDATE refresh_tokens SET is_revoked = true WHERE token_hash = ${oldHash}`;
  return createRefreshToken(sql, userId, userAgent, ipAddress);
}

export async function revokeAllRefreshTokens(sql, userId) {
  await sql`UPDATE refresh_tokens SET is_revoked = true WHERE user_id = ${userId}`;
}
