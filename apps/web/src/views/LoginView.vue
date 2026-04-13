<template>
  <div class="auth-page">
    <div class="auth-page__card">
      <div class="auth-page__logo"><AppLogo /></div>

      <h3 class="auth-card__title">Welcome back</h3>
      <p class="text-muted" style="margin-bottom: var(--space-6); text-align:center">
        Sign in to InConnect
      </p>

      <div v-if="registered" class="auth-notice auth-notice--success">
        Account created! Check your email for a verification link before logging in.
      </div>

      <form @submit.prevent="submit" novalidate>
        <div class="field">
          <label class="field__label">Email or username</label>
          <input v-model="form.identifier" class="field__input"
            :class="{ 'field__input--error': errors.identifier }"
            type="text" placeholder="ada@example.com or ada_lovelace"
            autocomplete="username" autofocus />
          <span class="field__error" v-if="errors.identifier">{{ errors.identifier }}</span>
        </div>

        <div class="field">
          <label class="field__label">
            Password
            <RouterLink to="/forgot-password" class="field-label__link">Forgot?</RouterLink>
          </label>
          <div class="field-password">
            <input v-model="form.password" class="field__input"
              :class="{ 'field__input--error': errors.password }"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password" />
            <button type="button" class="field-password__toggle" @click="showPassword = !showPassword" tabindex="-1">
              {{ showPassword ? 'Hide' : 'Show' }}
            </button>
          </div>
          <span class="field__error" v-if="errors.password">{{ errors.password }}</span>
        </div>

        <div class="field">
          <label class="checkbox-row">
            <input v-model="form.rememberMe" type="checkbox" />
            <span>Remember this device for 60 days</span>
          </label>
        </div>

        <div class="auth-notice auth-notice--error" v-if="serverError">{{ serverError }}</div>

        <button type="submit" class="btn btn--primary btn--full" :disabled="loading">
          <span v-if="loading">Signing in…</span>
          <span v-else>Sign in</span>
        </button>
      </form>

      <p class="auth-page__switch">
        No account? <RouterLink to="/register">Create one — it's free</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { useRouter, useRoute }     from 'vue-router'
import { useAuthStore }            from '@/stores/auth.js'
import { useUiStore }              from '@/stores/ui.js'
import { api }                     from '@/utils/api.js'
import AppLogo from '@/components/ui/AppLogo.vue'

const router = useRouter()
const route  = useRoute()
const auth   = useAuthStore()
const ui     = useUiStore()

const form        = reactive({ identifier: '', password: '', rememberMe: false })
const errors      = reactive({ identifier: '', password: '' })
const serverError = ref('')
const loading     = ref(false)
const showPassword = ref(false)
const registered  = computed(() => route.query.registered === '1')

async function submit() {
  errors.identifier = form.identifier ? '' : 'Email or username is required.'
  errors.password   = form.password   ? '' : 'Password is required.'
  if (errors.identifier || errors.password) return

  serverError.value = ''
  loading.value     = true

  try {
    const res = await api.post('/api/v1/auth/login', {
      identifier: form.identifier,
      password:   form.password,
      rememberMe: form.rememberMe,
    })

    auth.setSession(res.data, true)
    ui.flash(`Welcome back, ${res.data.firstname}!`, 'success')

    const redirect = route.query.redirect
    router.push(typeof redirect === 'string' ? redirect : '/feed')
  } catch (err) {
    serverError.value = err.message || 'Login failed. Please check your credentials.'
    if (err.code === 'ACCOUNT_LOCKED') {
      serverError.value = 'Account temporarily locked after too many failed attempts. Try again in 30 minutes.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page          { min-height: 100dvh; display: flex; align-items: center; justify-content: center; background: var(--color-bg-2); padding: var(--space-6) var(--space-4); }
.auth-page__card    { background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl); padding: var(--space-8); width: 100%; max-width: 400px; }
.auth-page__logo    { display: flex; justify-content: center; margin-bottom: var(--space-6); }
.auth-card__title   { text-align: center; font-size: var(--text-xl); margin-bottom: var(--space-2); }
.field              { margin-bottom: var(--space-5); }
.field-label__link  { float: right; font-size: var(--text-xs); color: var(--ic-teal-700); font-family: var(--font-mono); font-weight: var(--weight-normal); }
.field-password     { position: relative; }
.field-password .field__input { padding-right: 64px; }
.field-password__toggle { position: absolute; right: var(--space-3); top: 50%; transform: translateY(-50%); font-size: var(--text-xs); color: var(--color-text-muted); font-family: var(--font-mono); }
.checkbox-row       { display: flex; align-items: center; gap: var(--space-3); font-size: var(--text-sm); cursor: pointer; }
.checkbox-row input { accent-color: var(--ic-teal-700); }
.auth-notice        { padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); font-size: var(--text-sm); margin-bottom: var(--space-4); }
.auth-notice--success { background: var(--ic-teal-50); color: var(--ic-teal-800); border: 1px solid var(--ic-teal-200); }
.auth-notice--error   { background: var(--ic-coral-light); color: var(--ic-coral); border: 1px solid var(--ic-coral); }
.auth-page__switch  { text-align: center; font-size: var(--text-sm); color: var(--color-text-muted); margin-top: var(--space-5); }
.auth-page__switch a { color: var(--ic-teal-700); font-weight: var(--weight-medium); }
</style>
