export async function logConsent(
  sql,
  { userId, consentType, action, version, ipAddress, userAgent, metadata },
) {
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
}

export async function logSecurityEvent(
  sql,
  {
    userId,
    eventType,
    ipAddress,
    userAgent,
    metadata,
    riskLevel = "low",
    flagged = false,
  },
) {
  await sql`
    INSERT INTO security_audit
      (user_id, event_type, ip_address, user_agent, metadata, risk_level, is_flagged, created_at)
    VALUES (
      ${userId || null},
      ${eventType},
      ${ipAddress || null},
      ${userAgent || null},
      ${metadata ? JSON.stringify(metadata) : null},
      ${riskLevel},
      ${flagged},
      NOW()
    )
  `;
}
