import { generateInvoiceNumber } from "../utils/uid.js";

export async function credit(
  sql,
  { userId, amount, txType, description, referenceId, fiscalYear, fiscalMonth },
) {
  await sql.begin(async (tx) => {
    await tx`
      UPDATE user_liquidity
      SET balance = balance + ${amount}, total_inflow = total_inflow + ${amount}, updated_at = NOW()
      WHERE user_id = ${userId}
    `;
    await tx`
      INSERT INTO liquidity_ledger
        (user_id, direction, amount, tx_type, description, reference_id, created_at)
      VALUES (${userId}, 'inflow', ${amount}, ${txType}, ${description || null}, ${referenceId || null}, NOW())
    `;
    await tx`
      INSERT INTO financial_audit
        (user_id, tx_type, amount, direction, description, reference_id,
         fiscal_year, fiscal_month, created_at)
      VALUES (
        ${userId}, ${txType}, ${amount}, 'inflow', ${description || null}, ${referenceId || null},
        ${fiscalYear || new Date().getFullYear()},
        ${fiscalMonth || new Date().getMonth() + 1},
        NOW()
      )
    `;
  });
}

export async function debit(
  sql,
  { userId, amount, txType, description, referenceId, fiscalYear, fiscalMonth },
) {
  const [wallet] =
    await sql`SELECT balance FROM user_liquidity WHERE user_id = ${userId}`;
  if (!wallet || Number(wallet.balance) < amount) {
    const { AppError, ERROR_CODES } = await import("../utils/errors.js");
    throw new AppError(
      "Insufficient Liquidity balance.",
      ERROR_CODES.PAYMENT_FAILED,
      402,
    );
  }

  await sql.begin(async (tx) => {
    await tx`
      UPDATE user_liquidity
      SET balance = balance - ${amount}, total_outflow = total_outflow + ${amount}, updated_at = NOW()
      WHERE user_id = ${userId}
    `;
    await tx`
      INSERT INTO liquidity_ledger
        (user_id, direction, amount, tx_type, description, reference_id, created_at)
      VALUES (${userId}, 'outflow', ${amount}, ${txType}, ${description || null}, ${referenceId || null}, NOW())
    `;
    await tx`
      INSERT INTO financial_audit
        (user_id, tx_type, amount, direction, description, reference_id,
         fiscal_year, fiscal_month, created_at)
      VALUES (
        ${userId}, ${txType}, ${amount}, 'outflow', ${description || null}, ${referenceId || null},
        ${fiscalYear || new Date().getFullYear()},
        ${fiscalMonth || new Date().getMonth() + 1},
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
    SELECT COUNT(*)::int AS total FROM liquidity_ledger WHERE user_id = ${userId}
  `;
  const rows = await sql`
    SELECT entry_id, direction, amount, tx_type, description, reference_id, created_at
    FROM liquidity_ledger
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return { rows, total };
}
