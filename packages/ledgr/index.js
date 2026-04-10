export async function submitToAuthority(_invoice) {
  // Fiscal reporting is disabled in Phase 1.
  // Enabled via site_config.fiscal_reporting_enabled = true.
  // When enabled, this function submits qualifying invoices to the authority.
  throw new Error("Fiscal reporting is not enabled.");
}
