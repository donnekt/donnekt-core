import { AppError, ERROR_CODES } from "../utils/errors.js";

export async function credit(
  sql,
  { userId, amount, txType, description, referenceId },
) {
  const now = new Date();
  await sql.begin(async (tx) => {
    await tx`
      UPDATE user_liquidity
      SET balance      = balance + ${amount},
          total_inflow = total_inflow + ${amount},
          last_updated = NOW()
      WHERE user_id = ${userId}
    `;
    await tx`
      INSERT INTO financial_audit
        (event_type, user_id, amount, currency, description,
         gateway_ref, fiscal_year, fiscal_month, created_at)
      VALUES (
        ${txType || "credit"},
        ${userId},
        ${amount},
        'RWF',
        ${description || null},
        ${referenceId ? String(referenceId) : null},
        ${now.getFullYear()},
        ${now.getMonth() + 1},
        NOW()
      )
    `;
  });
}

export async function debit(
  sql,
  { userId, amount, txType, description, referenceId },
) {
  const [wallet] =
    await sql`SELECT balance FROM user_liquidity WHERE user_id = ${userId}`;
  if (!wallet || Number(wallet.balance) < amount) {
    throw new AppError(
      "Insufficient Liquidity balance.",
      ERROR_CODES.PAYMENT_FAILED,
      402,
    );
  }

  const now = new Date();
  await sql.begin(async (tx) => {
    await tx`
      UPDATE user_liquidity
      SET balance       = balance - ${amount},
          total_outflow = total_outflow + ${amount},
          last_updated  = NOW()
      WHERE user_id = ${userId}
    `;
    await tx`
      INSERT INTO financial_audit
        (event_type, user_id, amount, currency, description,
         gateway_ref, fiscal_year, fiscal_month, created_at)
      VALUES (
        ${txType || "debit"},
        ${userId},
        ${amount},
        'RWF',
        ${description || null},
        ${referenceId ? String(referenceId) : null},
        ${now.getFullYear()},
        ${now.getMonth() + 1},
        NOW()
      )
    `;
  });
}

export async function getBalance(sql, userId) {
  const [row] = await sql`
    SELECT balance, total_inflow, total_outflow FROM user_liquidity WHERE user_id = ${userId}
  `;
  return row || { balance: 0, totalInflow: 0, totalOutflow: 0 };
}

export async function getLedger(sql, userId, limit = 20, offset = 0) {
  const [{ total }] = await sql`
    SELECT COUNT(*)::int AS total FROM financial_audit WHERE user_id = ${userId}
  `;
  const rows = await sql`
    SELECT audit_id AS entry_id, event_type AS tx_type, amount,
           description, gateway_ref AS reference_id, created_at
    FROM financial_audit
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return { rows, total };
}
