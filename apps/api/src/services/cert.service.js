import { signCertificate } from "./signing.service.js";
import { sms } from "../messages/sms.messages.js";
import { notifyUser } from "./notify.service.js";
import { APP_URL } from "@inconnect/shared";
import { randomBytes } from "crypto";

export async function issueCertificate(
  sql,
  { userId, listingId, applicationId },
) {
  const certNumber = `IC-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;

  const [user] = await sql`
    SELECT u.firstname, u.lastname, u.email,
           up.strongest_skill,
           l.title AS course_title, la.navigator_name
    FROM users u
    LEFT JOIN user_profile up ON up.user_id = u.user_id
    LEFT JOIN launchpad_listings l ON l.listing_id = ${listingId}
    LEFT JOIN (
      SELECT created_by, firstname || ' ' || lastname AS navigator_name
      FROM launchpad_listings ll JOIN users nu ON nu.user_id = ll.created_by
      WHERE ll.listing_id = ${listingId}
    ) la ON true
    WHERE u.user_id = ${userId}
  `;
  if (!user) throw new Error("User not found for certificate issuance");

  const payload = {
    certNumber,
    recipientName: `${user.firstname} ${user.lastname}`,
    courseTitle: user.courseTitle,
    issuedAt: new Date().toISOString(),
    issuer: "InConnect — Onnect LLC",
    platform: APP_URL,
  };

  const signature = signCertificate(payload);

  const [cert] = await sql`
    INSERT INTO certifications
      (user_id, listing_id, application_id, cert_number,
       issued_at, is_revoked, created_at)
    VALUES (
      ${userId}, ${listingId}, ${applicationId || null},
      ${certNumber}, NOW(), false, NOW()
    )
    RETURNING cert_id, cert_number, issued_at
  `;

  await sql`
    INSERT INTO cert_signatures (cert_id, payload_hash, signature, algorithm, signed_at)
    VALUES (
      ${cert.certId},
      ${Buffer.from(JSON.stringify(payload)).toString("base64")},
      ${signature},
      'RSA-PSS-SHA256',
      NOW()
    )
  `;

  setImmediate(() =>
    notifyUser(sql, userId, {
      smsText: sms.certReady(certNumber),
      signalTitle: "Certificate ready",
      signalBody: `Your certificate ${certNumber} is ready to download.`,
      signalType: "success",
    }),
  );

  return cert;
}

export async function verifyCert(sql, certNumber) {
  const [cert] = await sql`
    SELECT c.cert_id, c.cert_number, c.issued_at, c.is_revoked,
           cs.payload_hash, cs.signature, cs.algorithm,
           u.firstname, u.lastname,
           l.title AS course_title
    FROM certifications c
    JOIN cert_signatures cs ON cs.cert_id = c.cert_id
    JOIN users u            ON u.user_id = c.user_id
    LEFT JOIN launchpad_listings l ON l.listing_id = c.listing_id
    WHERE c.cert_number = ${certNumber}
  `;
  if (!cert) return null;
  return {
    certNumber: cert.certNumber,
    recipientName: `${cert.firstname} ${cert.lastname}`,
    courseTitle: cert.courseTitle,
    issuedAt: cert.issuedAt,
    isRevoked: cert.isRevoked,
    verified: !cert.isRevoked,
  };
}
