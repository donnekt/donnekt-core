import { randomBytes } from "crypto";

export function generateDisplayUid(prefix = "IC") {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = randomBytes(8);
  let uid = prefix;
  for (let i = 0; i < 8; i++) {
    uid += chars[bytes[i] % chars.length];
  }
  return uid;
}

export function generateToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}

export function generateInvoiceNumber(year = new Date().getFullYear()) {
  const seq = String(Math.floor(Math.random() * 99999 + 1)).padStart(5, "0");
  return `INV-${year}-${seq}`;
}
