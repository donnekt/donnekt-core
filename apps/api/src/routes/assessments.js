import {
  getAssessment,
  startAttempt,
  recordAnswer,
  recordEvent,
  submitAttempt,
} from "../services/assessment.service.js";
import { AppError, ERROR_CODES } from "../utils/errors.js";

export default async function assessmentRoutes(fastify) {
  fastify.get(
    "/assessments/:listingId",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const result = await getAssessment(
        fastify.sql,
        parseInt(request.params.listingId),
        request.user.userId,
      );
      reply.send({ data: result });
    },
  );

  fastify.post(
    "/assessments/start",
    {
      onRequest: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 day" } },
    },
    async (request, reply) => {
      const { laId } = request.body || {};
      if (!laId)
        throw new AppError(
          "Assessment ID required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );

      const attempt = await startAttempt(
        fastify.sql,
        laId,
        request.user.userId,
        request.clientIp,
        request.headers["user-agent"],
      );
      reply
        .code(201)
        .send({ data: attempt, message: "Assessment started. Good luck." });
    },
  );

  fastify.post(
    "/assessments/:attemptId/answer",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { questionId, answer, timeSpentSec } = request.body || {};
      if (!questionId || answer === undefined) {
        throw new AppError(
          "questionId and answer are required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      }
      await recordAnswer(
        fastify.sql,
        parseInt(request.params.attemptId),
        request.user.userId,
        {
          questionId,
          answer,
          timeSpentSec,
        },
      );
      reply.send({ data: null, message: "Answer recorded." });
    },
  );

  fastify.post(
    "/assessments/:attemptId/event",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { eventType, metadata } = request.body || {};
      if (!eventType)
        throw new AppError(
          "eventType is required.",
          ERROR_CODES.VALIDATION_ERROR,
          422,
        );
      await recordEvent(
        fastify.sql,
        parseInt(request.params.attemptId),
        request.user.userId,
        { eventType, metadata },
      );
      reply.code(204).send();
    },
  );

  fastify.post(
    "/assessments/:attemptId/submit",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const result = await submitAttempt(
        fastify.sql,
        parseInt(request.params.attemptId),
        request.user.userId,
      );

      const { sms: smsMsg } = await import("../messages/sms.messages.js");
      const { notifyUser } = await import("../services/notify.service.js");
      setImmediate(() =>
        notifyUser(fastify.sql, request.user.userId, {
          smsText: smsMsg.assessmentResult(result.passed, result.score),
          signalTitle: result.passed
            ? "Assessment passed!"
            : "Assessment result",
          signalBody: `You scored ${result.score}%. ${result.passed ? "Proceed to payment." : "Review feedback and try again."}`,
          signalType: result.passed ? "success" : "warning",
        }),
      );

      reply.send({
        data: result,
        message: result.passed
          ? "Congratulations — you passed!"
          : `Score: ${result.score}%. Keep going.`,
      });
    },
  );

  fastify.get(
    "/assessments/my-attempts",
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const rows = await fastify.sql`
      SELECT a.attempt_id, a.la_id, a.status, a.score, a.passed, a.started_at, a.submitted_at,
             la.title AS assessment_title, l.title AS listing_title
      FROM assessment_attempts a
      JOIN launchpad_assessments la ON la.la_id = a.la_id
      JOIN launchpad_listings l     ON l.listing_id = la.listing_id
      WHERE a.user_id = ${request.user.userId}
      ORDER BY a.started_at DESC
      LIMIT 20
    `;
      reply.send({ data: rows });
    },
  );
}
