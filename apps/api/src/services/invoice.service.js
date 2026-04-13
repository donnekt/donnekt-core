import { generateInvoiceNumber } from "../utils/uid.js";

export async function createInvoice(
  sql,
  { userId, listingId, applicationId, amount, currency = "RWF", vatRate = 0 },
) {
  const invoiceNumber = generateInvoiceNumber();
  const vatAmount = Math.round(amount * (vatRate / 100));
  const totalAmount = amount + vatAmount;
  const now = new Date();

  const [invoice] = await sql`
    INSERT INTO invoices
      (invoice_number, user_id, listing_id, application_id,
       subtotal, vat_rate, vat_amount, total_amount, currency,
       status, fiscal_year, fiscal_month, issued_at, created_at)
    VALUES (
      ${invoiceNumber}, ${userId}, ${listingId || null}, ${applicationId || null},
      ${amount}, ${vatRate}, ${vatAmount}, ${totalAmount}, ${currency},
      'issued', ${now.getFullYear()}, ${now.getMonth() + 1},
      NOW(), NOW()
    )
    RETURNING invoice_id, invoice_number, total_amount, issued_at
  `;
  return invoice;
}

export async function getInvoice(sql, invoiceId, userId) {
  const [inv] = await sql`
    SELECT i.*, u.firstname, u.lastname, u.email,
           l.title AS listing_title
    FROM invoices i
    JOIN users u ON u.user_id = i.user_id
    LEFT JOIN launchpad_listings l ON l.listing_id = i.listing_id
    WHERE i.invoice_id = ${invoiceId} AND i.user_id = ${userId}
  `;
  return inv || null;
}
