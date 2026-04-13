import { requestPayment, checkStatus } from "@inconnect/payments";
import { credit } from "./liquidity.service.js";
import { notifyUser } from "./notify.service.js";
import { sms } from "../messages/sms.messages.js";
import { email } from "../messages/email.messages.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";
import { randomUUID } from "crypto";

export async function initiatePayment(
  sql,
  { userId, phone, amount, listingId, callbackUrl },
) {
  const transactionId = randomUUID();

  const [existing] = await sql`
    SELECT transaction_id FROM transactions
    WHERE user_id = ${userId} AND status = 'PENDING' AND listing_id = ${listingId || null}
    AND created_at > NOW() - INTERVAL '10 minutes'
  `;
  if (existing)
    throw new AppError(
      "A payment for this is already pending.",
      ERROR_CODES.CONFLICT,
      409,
    );

  await sql`
    INSERT INTO transactions
      (transaction_id, user_id, listing_id, phone, amount, currency, status, gateway_transaction_id, created_at)
    VALUES (
      ${transactionId}, ${userId}, ${listingId || null}, ${phone},
      ${amount}, 'RWF', 'PENDING', ${transactionId}, NOW()
    )
  `;

  const result = await requestPayment({
    phone,
    amount,
    transactionId,
    callbackUrl,
  });

  await sql`
    UPDATE transactions
    SET gateway_transaction_id = ${result.gatewayTransactionId || transactionId},
        status = ${result.status}, updated_at = NOW()
    WHERE transaction_id = ${transactionId}
  `;

  if (result.status === "FAILED") {
    throw new AppError(
      "Payment gateway rejected the request.",
      ERROR_CODES.PAYMENT_FAILED,
      502,
    );
  }

  const [user] =
    await sql`SELECT firstname FROM users WHERE user_id = ${userId}`;

  setImmediate(() =>
    notifyUser(sql, userId, {
      smsText: sms.paymentPending(amount),
      signalTitle: "Payment pending",
      signalBody: `Your payment of ${amount} RWF is awaiting approval on your phone.`,
      signalType: "info",
    }),
  );

  return { transactionId, status: result.status };
}

export async function handleCallback(sql, payload) {
  const { requesttransactionid, status, responsecode, amount, mobilenumber } =
    payload;

  const [tx] = await sql`
    SELECT transaction_id, user_id, listing_id, amount
    FROM transactions
    WHERE gateway_transaction_id = ${requesttransactionid}
  `;
  if (!tx) return;

  const mappedStatus = responsecode === 200 ? "SUCCESS" : "FAILED";

  await sql`
    UPDATE transactions SET status = ${mappedStatus}, updated_at = NOW()
    WHERE transaction_id = ${tx.transactionId}
  `;

  if (mappedStatus === "SUCCESS") {
    const now = new Date();
    await credit(sql, {
      userId: tx.userId,
      amount: Number(amount || tx.amount),
      txType: "enrollment",
      description: `Payment confirmed — Ref: ${requesttransactionid}`,
      referenceId: tx.transactionId,
      fiscalYear: now.getFullYear(),
      fiscalMonth: now.getMonth() + 1,
    });

    const [user] =
      await sql`SELECT firstname, email FROM users WHERE user_id = ${tx.userId}`;

    setImmediate(() =>
      notifyUser(sql, tx.userId, {
        subject: email.paymentConfirmedSubject(),
        html: email.paymentConfirmedHtml(
          user.firstname,
          Number(amount || tx.amount),
          "RWF",
          requesttransactionid,
        ),
        smsText: sms.paymentSuccess(
          Number(amount || tx.amount),
          "RWF",
          requesttransactionid,
        ),
        signalTitle: "Payment confirmed",
        signalBody: `${Number(amount || tx.amount)} RWF received. Ref: ${requesttransactionid}`,
        signalType: "success",
      }),
    );
  } else {
    setImmediate(() =>
      notifyUser(sql, tx.userId, {
        smsText: sms.paymentFailed(Number(amount || tx.amount)),
        signalTitle: "Payment failed",
        signalBody: "Your payment could not be processed. Please try again.",
        signalType: "error",
      }),
    );
  }
}

export async function getTransactionStatus(sql, transactionId, userId) {
  const [tx] = await sql`
    SELECT transaction_id, status, amount, currency, created_at, updated_at
    FROM transactions
    WHERE transaction_id = ${transactionId} AND user_id = ${userId}
  `;
  if (!tx)
    throw new AppError("Transaction not found.", ERROR_CODES.NOT_FOUND, 404);
  return tx;
}
