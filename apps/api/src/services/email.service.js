import { Resend } from "resend";
import { APP_EMAIL_FROM } from "@inconnect/shared";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM || APP_EMAIL_FROM;

export async function sendEmail({ to, subject, html }) {
  return resend.emails.send({ from: FROM, to, subject, html });
}
