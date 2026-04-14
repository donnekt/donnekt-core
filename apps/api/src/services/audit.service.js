export async function logConsent(
  sql,
  { userId, consentType, action, version, ipAddress, userAgent, metadata },
) {
  try {
    await sql`
      INSERT INTO consent_log
        (user_id, consent_type, action, version, ip_address, user_agent, metadata, created_at)
      VALUES (
        ${userId},
        ${consentType},
        ${action},
        ${version || "1.0"},
        ${ipAddress || null},
        ${userAgent || null},
        ${metadata ? JSON.stringify(metadata) : null},
        NOW()
      )
    `;
  } catch {}
}

export async function logSecurityEvent(
  sql,
  {
    userId,
    eventType,
    ipAddress,
    userAgent,
    riskLevel = "low",
    flagged = false,
    oldValue = null,
    newValue = null,
  },
) {
  try {
    await sql`
      INSERT INTO security_audit
        (event_type, user_id, ip_address, user_agent,
         risk_level, is_flagged, old_value, new_value, created_at)
      VALUES (
        ${eventType},
        ${userId || null},
        ${ipAddress || null},
        ${userAgent || null},
        ${riskLevel},
        ${flagged},
        ${oldValue ? JSON.stringify(oldValue) : null},
        ${newValue ? JSON.stringify(newValue) : null},
        NOW()
      )
    `;
  } catch {}
}
