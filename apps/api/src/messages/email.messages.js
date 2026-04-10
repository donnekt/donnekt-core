import {
  APP_URL,
  APP_NAME,
  APP_COMPANY,
  APP_DOMAIN,
  APP_SUPPORT_EMAIL,
} from "@inconnect/shared";

const base = (content) => `
<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:32px;color:#0C1A14;background:#ffffff">
  ${content}
  <hr style="border:none;border-top:1px solid #E1F5EE;margin:32px 0 16px">
  <p style="font-size:12px;color:#8AADA0;line-height:1.6">
    ${APP_NAME} &mdash; ${APP_COMPANY} &middot; ${APP_DOMAIN}<br>
    Built with Anthropic technology for East Africa's next generation.
  </p>
</div>`;

const btn = (href, label) =>
  `<a href="${href}" style="display:inline-block;margin:24px 0;padding:14px 28px;
   background:#0A5240;color:#fff;text-decoration:none;border-radius:8px;
   font-family:'DM Sans',Arial,sans-serif;font-size:15px;font-weight:500">${label}</a>`;

export const email = {
  verifySubject: () => `Verify your email — ${APP_NAME}`,
  verifyHtml: (firstname, link) =>
    base(`
    <h2 style="color:#0F6E56;font-size:24px;margin-bottom:8px">Verify your email</h2>
    <p style="font-size:16px;line-height:1.6">Hi ${firstname},</p>
    <p style="font-size:16px;line-height:1.6">
      Click the button below to verify your ${APP_NAME} account. This link expires in 24 hours.
    </p>
    ${btn(link, "Verify my email")}
    <p style="font-size:13px;color:#5A7A6A">If you did not create an account, ignore this email.</p>
  `),

  welcomeSubject: () => `Welcome to ${APP_NAME}`,
  welcomeHtml: (firstname) =>
    base(`
    <h2 style="color:#0F6E56;font-size:24px;margin-bottom:8px">Welcome to ${APP_NAME}</h2>
    <p style="font-size:16px;line-height:1.6">Hi ${firstname},</p>
    <p style="font-size:16px;line-height:1.6">
      Your account is verified. Start building, connecting, and getting recognized.
    </p>
    ${btn(`${APP_URL}/feed`, "Go to my feed")}
  `),

  resetSubject: () => `Reset your password — ${APP_NAME}`,
  resetHtml: (firstname, link) =>
    base(`
    <h2 style="color:#0F6E56;font-size:24px;margin-bottom:8px">Reset your password</h2>
    <p style="font-size:16px;line-height:1.6">Hi ${firstname},</p>
    <p style="font-size:16px;line-height:1.6">
      Click below to reset your password. This link expires in 1 hour.
    </p>
    ${btn(link, "Reset my password")}
    <p style="font-size:13px;color:#5A7A6A">If you did not request this, your account is safe — ignore this email.</p>
  `),

  lockoutSubject: () => `Account temporarily locked — ${APP_NAME}`,
  lockoutHtml: (firstname) =>
    base(`
    <h2 style="color:#D85A30;font-size:24px;margin-bottom:8px">Account temporarily locked</h2>
    <p style="font-size:16px;line-height:1.6">Hi ${firstname},</p>
    <p style="font-size:16px;line-height:1.6">
      Your account was temporarily locked after multiple failed login attempts.
      Try again in 30 minutes. If this was not you, reset your password immediately.
    </p>
    ${btn(`${APP_URL}/forgot-password`, "Reset my password")}
    <p style="font-size:13px;color:#5A7A6A">
      Need help? Contact us at <a href="mailto:${APP_SUPPORT_EMAIL}" style="color:#0F6E56">${APP_SUPPORT_EMAIL}</a>
    </p>
  `),

  paymentConfirmedSubject: () => `Payment confirmed — ${APP_NAME}`,
  paymentConfirmedHtml: (firstname, amount, currency, invoiceNumber) =>
    base(`
    <h2 style="color:#0F6E56;font-size:24px;margin-bottom:8px">Payment confirmed</h2>
    <p style="font-size:16px;line-height:1.6">Hi ${firstname},</p>
    <p style="font-size:16px;line-height:1.6">
      Your payment of <strong>${amount} ${currency}</strong> has been received.
      Invoice: <strong>${invoiceNumber}</strong>
    </p>
    ${btn(`${APP_URL}/liquidity`, "View my Liquidity")}
  `),
};
