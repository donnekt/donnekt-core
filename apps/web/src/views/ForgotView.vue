<template>
  <div class="auth-page">
    <div class="auth-page__card">
      <div class="auth-page__logo"><AppLogo /></div>
      <h3 class="auth-card__title">Reset your password</h3>
      <p class="text-muted" style="text-align:center; margin-bottom: var(--space-6)">
        Enter your email and we'll send a reset link.
      </p>

      <div v-if="sent" class="auth-notice auth-notice--success">
        If an account exists for this email, a reset link has been sent. Check your inbox.
      </div>

      <form v-else @submit.prevent="submit" novalidate>
        <div class="field">
          <label class="field__label">Email address</label>
          <input v-model="email" class="field__input"
            :class="{ 'field__input--error': error }"
            type="email" placeholder="ada@example.com" autocomplete="email" autofocus />
          <span class="field__error" v-if="error">{{ error }}</span>
        </div>

        <button type="submit" class="btn btn--primary btn--full" :disabled="loading">
          <span v-if="loading">Sending…</span>
          <span v-else">Send reset link</span>
        </button>
      </form>

      <p class="auth-page__switch">
        <RouterLink to="/login">← Back to login</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '@/utils/api.js'
import AppLogo from '@/components/ui/AppLogo.vue'

const email   = ref('')
const error   = ref('')
const loading = ref(false)
const sent    = ref(false)

async function submit() {
  error.value = ''
  if (!email.value.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
    error.value = 'A valid email address is required.'
    return
  }
  loading.value = true
  try {
    await api.post('/api/v1/auth/forgot-password', { email: email.value })
    sent.value = true
  } catch {
    sent.value = true
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page       { min-height: 100dvh; display: flex; align-items: center; justify-content: center; background: var(--color-bg-2); padding: var(--space-6) var(--space-4); }
.auth-page__card { background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl); padding: var(--space-8); width: 100%; max-width: 400px; }
.auth-page__logo { display: flex; justify-content: center; margin-bottom: var(--space-6); }
.auth-card__title { text-align: center; font-size: var(--text-xl); margin-bottom: var(--space-2); }
.field           { margin-bottom: var(--space-5); }
.auth-notice     { padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); font-size: var(--text-sm); margin-bottom: var(--space-4); }
.auth-notice--success { background: var(--ic-teal-50); color: var(--ic-teal-800); border: 1px solid var(--ic-teal-200); }
.auth-page__switch { text-align: center; font-size: var(--text-sm); margin-top: var(--space-5); }
.auth-page__switch a { color: var(--ic-teal-700); font-weight: var(--weight-medium); }
</style>
