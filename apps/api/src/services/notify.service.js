import { sendEmail } from "./email.service.js";
import { sendSms } from "@inconnect/sms";

export async function notifyUser(
  sql,
  userId,
  { subject, html, smsText, signalTitle, signalBody, signalType = "info" },
) {
  const [prefs] = await sql`
    SELECT notif_channel FROM user_controls WHERE user_id = ${userId}
  `;
  const channel = prefs?.notifChannel || "email";

  const [user] =
    await sql`SELECT email, telephone FROM users WHERE user_id = ${userId}`;
  if (!user) return;

  if ((channel === "email" || channel === "both") && subject && html) {
    setImmediate(async () => {
      try {
        await sendEmail({ to: user.email, subject, html });
      } catch {}
    });
  }

  if ((channel === "sms" || channel === "both") && smsText && user.telephone) {
    setImmediate(async () => {
      try {
        await sendSms(user.telephone, smsText);
      } catch {}
    });
  }

  if (signalTitle) {
    setImmediate(async () => {
      try {
        await sql`
          INSERT INTO signals (user_id, title, body, signal_type, created_at)
          VALUES (${userId}, ${signalTitle}, ${signalBody || null}, ${signalType}, NOW())
        `;
      } catch {}
    });
  }
}
