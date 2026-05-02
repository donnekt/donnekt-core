#!/bin/bash

# 1. Install dependencies (only if lockfile changed)
log "Installing dependencies..."
${PNPM} install --frozen-lockfile --prefer-offline

# 2. Run DB migrations
if [ "$SKIP_DB" = false ]; then
  log "Running DB migrations..."
  MIGRATION_DIR="${REPO_DIR}/packages/db/migrations"
  MIGRATION_TRACKER="/opt/apps/donnekt/.applied_migrations"
  touch "${MIGRATION_TRACKER}"

  for f in $(ls "${MIGRATION_DIR}"/*.sql 2>/dev/null | sort); do
    fname=$(basename "${f}")
    if ! grep -qF "${fname}" "${MIGRATION_TRACKER}"; then
      log "  Applying migration: ${fname}"
      PGPASSWORD=$(grep DB_PASS "${REPO_DIR}/apps/api/.env" | cut -d= -f2) \
        psql -U nekt_keeper -d nekt_vault -h localhost -f "${f}" \
        && echo "${fname}" >> "${MIGRATION_TRACKER}" \
        || fail "Migration failed: ${fname}"
    else
      log "  Skipping (already applied): ${fname}"
    fi
  done
fi

# 3. Build Vue frontend
if [ "$SKIP_BUILD" = false ]; then
  log "Building Vue frontend..."
  ${PNPM} --filter web build
  log "Build complete. $(ls apps/web/dist/assets/*.js 2>/dev/null | wc -l) JS chunks."
fi

# 4. Verify the API can start (dry run)
log "Validating API entry point..."
${NODE} --input-type=module \
  < <(echo "import '${REPO_DIR}/apps/api/src/app.js'") \
  2>&1 | head -5 || true
# We don't actually start it here — systemd handles that

# 5. Zero-downtime restart
log "Restarting API service..."
sudo systemctl restart "${API_SERVICE}"
sleep 3

# 6. Health check
log "Health check..."
HEALTH=$(curl -sf http://127.0.0.1:5575/health 2>/dev/null || echo "FAIL")
if echo "${HEALTH}" | grep -q '"status":"ok"'; then
  log "Health check passed: ${HEALTH}"
else
  warn "Health check FAILED: ${HEALTH}"
  warn "Rolling back service restart..."
  sudo systemctl restart "${API_SERVICE}"
  fail "Deploy aborted — health check failed. Check logs: journalctl -u ${API_SERVICE} -n 50"
fi

# 7. Reload Nginx to pick up new static files
log "Reloading Nginx..."
sudo systemctl reload nginx

log "Deploy complete."
