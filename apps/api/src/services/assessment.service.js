import { AppError, ERROR_CODES } from "../utils/errors.js";
import { randomUUID } from "crypto";

export async function getAssessment(sql, listingId, userId) {
  const [listing] = await sql`
    SELECT la.la_id, la.title, la.time_limit_min, la.pass_score,
           la.randomize_questions, la.question_count, la.fmt
    FROM launchpad_assessments la
    WHERE la.listing_id = ${listingId} AND la.is_active = true
  `;
  if (!listing)
    throw new AppError(
      "No assessment found for this Launchpad.",
      ERROR_CODES.NOT_FOUND,
      404,
    );

  const [openAttempt] = await sql`
    SELECT attempt_id FROM assessment_attempts
    WHERE la_id = ${listing.laId} AND user_id = ${userId} AND status = 'in_progress'
  `;
  if (openAttempt)
    throw new AppError(
      "You have an assessment already in progress.",
      ERROR_CODES.CONFLICT,
      409,
    );

  let questions = await sql`
    SELECT question_id, question_text, question_type, difficulty, options
    FROM assessment_questions
    WHERE la_id = ${listing.laId} AND is_active = true
  `;

  if (listing.randomizeQuestions) {
    questions = questions.sort(() => Math.random() - 0.5);
  }
  if (listing.questionCount) {
    questions = questions.slice(0, listing.questionCount);
  }

  return {
    assessment: listing,
    questions: questions.map((q) => ({
      questionId: q.questionId,
      questionText: q.questionText,
      questionType: q.questionType,
      difficulty: q.difficulty,
      options: q.questionType === "mcq" ? q.options : undefined,
    })),
  };
}

export async function startAttempt(sql, laId, userId, ipAddress, userAgent) {
  const [listing] = await sql`
    SELECT la_id, time_limit_min FROM launchpad_assessments WHERE la_id = ${laId}
  `;
  if (!listing)
    throw new AppError("Assessment not found.", ERROR_CODES.NOT_FOUND, 404);

  const today = new Date().toISOString().slice(0, 10);
  const [{ count }] = await sql`
    SELECT COUNT(*)::int AS count FROM assessment_attempts
    WHERE la_id = ${laId} AND user_id = ${userId}
      AND started_at::date = ${today}::date
  `;
  if (count >= 5)
    throw new AppError(
      "Daily attempt limit reached.",
      ERROR_CODES.RATE_LIMITED,
      429,
    );

  const expiresAt = listing.timeLimitMin
    ? new Date(Date.now() + listing.timeLimitMin * 60 * 1000)
    : null;

  const [attempt] = await sql`
    INSERT INTO assessment_attempts
      (la_id, user_id, status, started_at, expires_at, ip_address, user_agent)
    VALUES (${laId}, ${userId}, 'in_progress', NOW(), ${expiresAt}, ${ipAddress || null}, ${userAgent || null})
    RETURNING attempt_id, started_at, expires_at
  `;
  return attempt;
}

export async function recordAnswer(
  sql,
  attemptId,
  userId,
  { questionId, answer, timeSpentSec },
) {
  const [attempt] = await sql`
    SELECT attempt_id, status, expires_at FROM assessment_attempts
    WHERE attempt_id = ${attemptId} AND user_id = ${userId}
  `;
  if (!attempt)
    throw new AppError("Attempt not found.", ERROR_CODES.NOT_FOUND, 404);
  if (attempt.status !== "in_progress")
    throw new AppError("Attempt is not active.", ERROR_CODES.FORBIDDEN, 403);
  if (attempt.expiresAt && new Date(attempt.expiresAt) < new Date()) {
    await sql`UPDATE assessment_attempts SET status = 'expired' WHERE attempt_id = ${attemptId}`;
    throw new AppError(
      "Assessment time has expired.",
      ERROR_CODES.FORBIDDEN,
      403,
    );
  }

  await sql`
    INSERT INTO assessment_answers (attempt_id, question_id, given_answer, time_spent_sec, answered_at)
    VALUES (${attemptId}, ${questionId}, ${JSON.stringify(answer)}, ${timeSpentSec || null}, NOW())
    ON CONFLICT (attempt_id, question_id) DO UPDATE
      SET given_answer = EXCLUDED.given_answer, time_spent_sec = EXCLUDED.time_spent_sec, answered_at = NOW()
  `;
}

export async function recordEvent(
  sql,
  attemptId,
  userId,
  { eventType, metadata },
) {
  const suspiciousTypes = [
    "tab_switch",
    "copy_attempt",
    "paste_attempt",
    "focus_lost",
    "blur",
  ];
  await sql`
    INSERT INTO assessment_events (attempt_id, user_id, event_type, metadata, occurred_at)
    VALUES (${attemptId}, ${userId}, ${eventType}, ${metadata ? JSON.stringify(metadata) : null}, NOW())
  `;
  if (suspiciousTypes.includes(eventType)) {
    await sql`
      UPDATE assessment_attempts
      SET suspicious_events = suspicious_events + 1
      WHERE attempt_id = ${attemptId}
    `;
  }
}

export async function submitAttempt(sql, attemptId, userId) {
  const [attempt] = await sql`
    SELECT a.attempt_id, a.la_id, a.status, a.expires_at, la.pass_score
    FROM assessment_attempts a
    JOIN launchpad_assessments la ON la.la_id = a.la_id
    WHERE a.attempt_id = ${attemptId} AND a.user_id = ${userId}
  `;
  if (!attempt)
    throw new AppError("Attempt not found.", ERROR_CODES.NOT_FOUND, 404);
  if (attempt.status !== "in_progress")
    throw new AppError("Attempt already submitted.", ERROR_CODES.CONFLICT, 409);

  const answers = await sql`
    SELECT aa.question_id, aa.given_answer, aq.correct_answer, aq.points
    FROM assessment_answers aa
    JOIN assessment_questions aq ON aq.question_id = aa.question_id
    WHERE aa.attempt_id = ${attemptId}
  `;

  let totalPoints = 0;
  let earnedPoints = 0;

  for (const a of answers) {
    totalPoints += Number(a.points || 1);
    const correct =
      JSON.stringify(a.givenAnswer) === JSON.stringify(a.correctAnswer);
    if (correct) earnedPoints += Number(a.points || 1);
  }

  const score =
    totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = score >= Number(attempt.passScore || 70);

  await sql`
    UPDATE assessment_attempts
    SET status = 'submitted', score = ${score}, passed = ${passed},
        submitted_at = NOW()
    WHERE attempt_id = ${attemptId}
  `;

  if (passed) {
    const [appRow] = await sql`
      SELECT application_id FROM launchpad_applications
      WHERE la_id = ${attempt.laId} AND user_id = ${userId}
    `;
    if (appRow) {
      await sql`
        UPDATE launchpad_applications SET status = 'pending_payment'
        WHERE application_id = ${appRow.applicationId}
      `;
    }
  }

  return { score, passed, passScore: attempt.passScore };
}
