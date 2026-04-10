import bcrypt from "bcryptjs";

const COST = 12;

export async function hashPassword(plain) {
  return bcrypt.hash(plain, COST);
}

export async function verifyPassword(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}
