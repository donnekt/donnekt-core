<template>
  <div class="auth-page">
    <div class="auth-page__card">
      <div class="auth-page__logo"><AppLogo /></div>
      <h3 class="auth-card__title">Choose a new password</h3>

      <div v-if="!token" class="auth-notice auth-notice--error">
        Invalid reset link. <RouterLink to="/forgot-password">Request a new one.</RouterLink>
      </div>

      <div v-else-if="done" class="auth-notice auth-notice--success">
        Password updated. <RouterLink to="/login">Sign in now.</RouterLink>
      </div>

      <form v-else @submit.prevent="submit" novalidate>
        <div class="field">
          <label class="field__label">New password</label>
          <div class="field-password">
            <input v-model="form.password" class="field__input"
              :class="{ 'field__input--error': errors.password }"
              :type="showPassword ? 'text' : 'password'"
              placeholder="At least 8 characters" autocomplete="new-password" />
            <button type="button" class="field-password__toggle" @click="showPassword = !showPassword" tabindex="-1">
              {{ showPassword ? 'Hide' : 'Show' }}
            </button>
          </div>
          <span class="field__hint">Min 8 chars, one uppercase, one number.</span>
          <span class="field__error" v-if="errors.password">{{ errors.password }}</span>
        </div>

        <div class="field">
          <label class="field__label">Confirm password</label>
          <input v-model="form.confirm" class="field__input"
            :class="{ 'field__input--error': errors.confirm }"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Repeat your password" autocomplete="new-password" />
          <span class="field__error" v-if="errors.confirm">{{ errors.confirm }}</span>
        </div>

        <div class="auth-notice auth-notice--error" v-if="serverError">{{ serverError }}</div>

        <button type="submit" class="btn btn--primary btn--full" :disabled="loading">
          <span v-if="loading">Updating…</span>
          <span v-else>Set new password</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRoute }  from 'vue-router'
import { api }       from '@/utils/api.js'
import AppLogo from '@/components/ui/AppLogo.vue'

const route       = useRoute()
const token       = ref('')
const form        = reactive({ password: '', confirm: '' })
const errors      = reactive({ password: '', confirm: '' })
const serverError = ref('')
const loading     = ref(false)
const done        = ref(false)
const showPassword = ref(false)

onMounted(() => { token.value = route.query.token || '' })

async function submit() {
  errors.password = ''
  errors.confirm  = ''
  serverError.value = ''

  if (form.password.length < 8)          errors.password = 'At least 8 characters required.'
  else if (!/[A-Z]/.test(form.password)) errors.password = 'At least one uppercase letter required.'
  else if (!/[0-9]/.test(form.password)) errors.password = 'At least one number required.'
  if (form.password !== form.confirm)    errors.confirm  = 'Passwords do not match.'
  if (errors.password || errors.confirm) return

  loading.value = true
  try {
    await api.post('/api/v1/auth/reset-password', { token: token.value, password: form.password })
    done.value = true
  } catch (err) {
    serverError.value = err.message || 'Reset failed. The link may have expired.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page       { min-height: 100dvh; display: flex; align-items: center; justify-content: center; background: var(--color-bg-2); padding: var(--space-6) var(--space-4); }
.auth-page__card { background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl); padding: var(--space-8); width: 100%; max-width: 400px; }
.auth-page__logo { display: flex; justify-content: center; margin-bottom: var(--space-6); }
.auth-card__title { text-align: center; font-size: var(--text-xl); margin-bottom: var(--space-6); }
.field           { margin-bottom: var(--space-5); }
.field-password  { position: relative; }
.field-password .field__input { padding-right: 64px; }
.field-password__toggle { position: absolute; right: var(--space-3); top: 50%; transform: translateY(-50%); font-size: var(--text-xs); color: var(--color-text-muted); font-family: var(--font-mono); }
.auth-notice     { padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); font-size: var(--text-sm); margin-bottom: var(--space-4); }
.auth-notice--success { background: var(--ic-teal-50); color: var(--ic-teal-800); border: 1px solid var(--ic-teal-200); }
.auth-notice--error   { background: var(--ic-coral-light); color: var(--ic-coral); border: 1px solid var(--ic-coral); }
</style>
