<template>
  <footer class="app-footer">
    <div class="footer-links">
      <RouterLink to="/privacy">{{ t('footer.privacy') || 'Privacy' }}</RouterLink>
      <RouterLink to="/terms">{{ t('footer.terms') || 'Terms' }}</RouterLink>
      <RouterLink to="/cookies">{{ t('footer.cookies') || 'Cookies' }}</RouterLink>
      <RouterLink to="/ai-policy">{{ t('footer.aiPolicy') || 'AI Policy' }}</RouterLink>
      <RouterLink to="/about">{{ t('footer.about') || 'About' }}</RouterLink>
    </div>
    <p class="footer-copy">&copy; {{ year }} Onnect LLC &middot; inconnect.com</p>
    <p class="footer-built">
      Built by Onnect LLC. Powered by Anthropic. Our developers engineered this platform in strategic partnership with Claude to ensure peak performance and reliability.
    </p>
  </footer>
</template>

<script setup>
import { t } from '@/utils/i18n.js'
const year = new Date().getFullYear()
</script>

<style scoped>
.app-footer      { padding: var(--space-8) var(--space-6); text-align: center; border-top: 1px solid var(--color-border); }
.footer-links    { display: flex; gap: var(--space-5); flex-wrap: wrap; justify-content: center; margin-bottom: var(--space-4); }
.footer-links a  { color: var(--color-text-faint); font-family: var(--font-mono); font-size: var(--text-xs); }
.footer-links a:hover { color: var(--color-brand); }
.footer-copy     { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text-faint); margin-bottom: var(--space-2); }
.footer-built    { font-size: 11px; color: var(--color-text-faint); max-width: 480px; margin: 0 auto; line-height: 1.5; }
</style>
