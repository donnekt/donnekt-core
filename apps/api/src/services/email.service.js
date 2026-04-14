import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM
  ? `Donnekt <${process.env.RESEND_FROM}>`
  : "Donnekt <go@run.inconnect.com>";

export async function sendEmail({ to, subject, html }) {
  return resend.emails.send({ from: FROM, to, subject, html });
}
