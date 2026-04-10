export const sms = {
  paymentPending: (amount, currency = "RWF") =>
    `InConnect: Your payment of ${amount} ${currency} is pending. Approve via USSD *182*7*1#.`,

  paymentSuccess: (amount, currency = "RWF", ref) =>
    `InConnect: Payment of ${amount} ${currency} confirmed. Ref: ${ref}. Enrollment is being processed.`,

  paymentFailed: (amount, currency = "RWF") =>
    `InConnect: Payment of ${amount} ${currency} failed. Try again or contact support@inconnect.com.`,

  emailVerify: (code) =>
    `InConnect: Your verification code is ${code}. Valid for 15 minutes.`,

  loginOtp: (code) =>
    `InConnect: Your login code is ${code}. Valid for 5 minutes. Do not share this.`,

  accountLocked: () =>
    `InConnect: Your account has been temporarily locked after multiple failed login attempts. Try again in 30 minutes.`,

  assessmentResult: (passed, score) =>
    passed
      ? `InConnect: Congratulations! You passed with ${score}%. Check your Signals for next steps.`
      : `InConnect: Your assessment score was ${score}%. Review the feedback in your Signals and apply again.`,

  installmentReminder: (amount, currency, dueDate) =>
    `InConnect: Your installment of ${amount} ${currency} is due on ${dueDate}. Log in to pay.`,

  sparkReceived: (amount, currency = "RWF", from) =>
    `InConnect: You received a ${amount} ${currency} Spark from ${from}. Added to your Liquidity.`,

  certReady: (certNumber) =>
    `InConnect: Your certificate #${certNumber} is ready. Download it from your profile.`,

  passwordReset: () =>
    `InConnect: A password reset link has been sent to your email. Valid for 1 hour.`,
};
