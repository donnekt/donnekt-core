<template>
  <footer class="app-footer">
    <div class="footer-links">
      <RouterLink to="/privacy">{{ t('footer.privacy') }}</RouterLink>
      <RouterLink to="/terms">{{ t('footer.terms') }}</RouterLink>
      <RouterLink to="/cookies">{{ t('footer.cookies') }}</RouterLink>
      <RouterLink to="/ai-policy">{{ t('footer.aiPolicy') }}</RouterLink>
    </div>
    <p class="footer-copy">
      &copy; {{ year }} {{ company }} &middot; {{ domain }}
    </p>
    <p class="footer-built">
      Built by {{ company }}. Powered by Anthropic. Our developers engineered this platform in strategic partnership with Claude to ensure peak performance and reliability.
    </p>
  </footer>
</template>

<script setup>
import { APP_COMPANY, APP_DOMAIN } from '@inconnect/shared'
import { t } from '@/utils/i18n.js'

const year    = new Date().getFullYear()
const company = APP_COMPANY
const domain  = APP_DOMAIN
</script>

<style scoped>
.footer-links { display: flex; gap: var(--space-5); flex-wrap: wrap; justify-content: center; margin-bottom: var(--space-4); }
.footer-links a { color: var(--color-text-faint); font-family: var(--font-mono); font-size: var(--text-xs); }
.footer-links a:hover { color: var(--color-brand); }
.footer-copy  { margin-bottom: var(--space-2); }
.footer-built { font-size: 11px; color: var(--color-text-faint); max-width: 480px; margin: 0 auto; line-height: 1.5; }
</style>
