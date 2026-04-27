import { requestPayment, checkStatus } from "@inconnect/payments";
import { credit } from "./liquidity.service.js";
import { notifyUser } from "./notify.service.js";
import { sms } from "../messages/sms.messages.js";
import { email } from "../messages/email.messages.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export async function initiatePayment(
  sql,
  { userId, phone, amount, listingId, callbackUrl },
) {
  const [existing] = await sql`
    SELECT transaction_id FROM transactions
    WHERE user_id = ${userId}
      AND status = 'PENDING'
      AND related_listing_id = ${listingId || null}
      AND created_at > NOW() - INTERVAL '10 minutes'
  `;
  if (existing)
    throw new AppError(
      "A payment for this is already pending.",
      ERROR_CODES.CONFLICT,
      409,
    );

  const [tx] = await sql`
    INSERT INTO transactions
      (user_id, amount, currency, type, phone, related_listing_id,
       listing_id, status, gateway_provider, created_at, updated_at)
    VALUES (
      ${userId}, ${amount}, 'RWF', 'enrollment',
      ${phone || null}, ${listingId || null}, ${listingId || null},
      'PENDING', 'intouch', NOW(), NOW()
    )
    RETURNING transaction_id
  `;

  const transactionId = String(tx.transactionId);
  const result = await requestPayment({
    phone,
    amount,
    transactionId,
    callbackUrl,
  });

  await sql`
    UPDATE transactions
    SET gateway_transaction_id = ${result.gatewayTransactionId || transactionId},
        gateway_provider = 'intouch',
        status = ${result.status},
        updated_at = NOW()
    WHERE transaction_id = ${tx.transactionId}
  `;

  if (result.status === "FAILED")
    throw new AppError(
      "Payment gateway rejected the request.",
      ERROR_CODES.PAYMENT_FAILED,
      502,
    );

  setImmediate(() =>
    notifyUser(sql, userId, {
      smsText: sms.paymentPending(amount),
      signalTitle: "Payment pending",
      signalBody: `Your payment of ${amount} RWF is awaiting approval on your phone.`,
      signalType: "info",
    }),
  );

  return { transactionId: tx.transactionId, status: result.status };
}

export async function handleCallback(sql, payload) {
  const { requesttransactionid, responsecode, amount } = payload;
  const mappedStatus = responsecode === 200 ? "SUCCESS" : "FAILED";

  const [tx] = await sql`
    SELECT transaction_id, user_id, related_listing_id, amount
    FROM transactions
    WHERE gateway_transaction_id = ${requesttransactionid}
       OR transaction_id::text   = ${requesttransactionid}
  `;
  if (!tx) return;

  await sql`
    UPDATE transactions
    SET status = ${mappedStatus}, callback_received = true,
        callback_at = NOW(), updated_at = NOW()
    WHERE transaction_id = ${tx.transactionId}
  `;

  if (mappedStatus === "SUCCESS") {
    const now = new Date();
    await credit(sql, {
      userId: tx.userId,
      amount: Number(amount || tx.amount),
      txType: "enrollment",
      description: `Payment confirmed — Ref: ${requesttransactionid}`,
      referenceId: String(tx.transactionId),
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
        signalBody: `${Number(amount || tx.amount)} RWF received.`,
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
