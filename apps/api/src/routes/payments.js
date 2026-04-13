import {
  initiatePayment,
  handleCallback,
  getTransactionStatus,
} from "../services/payment.service.js";
import { getBalance, getLedger } from "../services/liquidity.service.js";
import { paginatedResponse, parsePagination } from "../utils/paginate.js";
import { getBalance as gatewayBalance } from "@inconnect/payments";
import { AppError, ERROR_CODES } from "../utils/errors.js";
import { ROLES } from "@inconnect/shared";

export default async function paymentRoutes(fastify) {
  fastify.post(
    "/payments/request",
    {
      onRequest: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "1 hour" } },
    },
    async (request, reply) => {
      const { phone, amount, listingId } = request.body || {};

      if (!phone || !amount)
        throw new AppError(
          "Phone and amount are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      if (!phone.match(/^\+?[0-9]{9,15}$/))
        throw new AppError(
          "Invalid phone number.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      if (isNaN(amount) || Number(amount) < 100)
        throw new AppError(
          "Minimum payment is 100 RWF.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const result = await initiatePayment(fastify.sql, {
        userId: request.user.userId,
        phone,
        amount: Number(amount),
        listingId: listingId || null,
        callbackUrl: process.env.PAYMENT_CALLBACK_URL,
      });

      reply.code(202).send({
        data: { transactionId: result.transactionId, status: result.status },
        message: "Payment initiated. Approve on your phone via USSD *182*7*1#.",
      });
    },
  );

  fastify.post("/payments/callback", async (request, reply) => {
    await handleCallback(fastify.sql, request.body || {});
    reply.send({ success: true });
  });

  fastify.get(
    "/payments/status/:txId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const tx = await getTransactionStatus(
        fastify.sql,
        request.params.txId,
        request.user.userId,
      );
      reply.send({ data: tx });
    },
  );

  fastify.get(
    "/payments/balance",
    {
      onRequest: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    async (request, reply) => {
      if (![ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(request.user.role)) {
        throw new AppError(
          "Admin access required.",
          ERROR_CODES.FORBIDDEN,
          403,
        );
      }
      const result = await gatewayBalance();
      reply.send({ data: { balance: result.balance } });
    },
  );

  fastify.get(
    "/liquidity",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const balance = await getBalance(fastify.sql, request.user.userId);
      reply.send({ data: balance });
    },
  );

  fastify.get(
    "/liquidity/ledger",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { limit, offset } = parsePagination(request.query);
      const { rows, total } = await getLedger(
        fastify.sql,
        request.user.userId,
        limit,
        offset,
      );
      reply.send(paginatedResponse(rows, total, limit, offset));
    },
  );
}
