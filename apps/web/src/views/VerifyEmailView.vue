<template>
  <div class="auth-page">
    <div class="auth-page__card" style="text-align: center">
      <div class="auth-page__logo"><AppLogo /></div>

      <div v-if="state === 'loading'">
        <AppSpinner :size="40" style="margin: 0 auto var(--space-4)" />
        <p class="text-muted">Verifying your email…</p>
      </div>

      <div v-else-if="state === 'success'">
        <div style="font-size: 48px; margin-bottom: var(--space-4)">✅</div>
        <h3>Email verified!</h3>
        <p class="text-muted" style="margin-top: var(--space-3)">
          Welcome to InConnect{{ firstname ? `, ${firstname}` : '' }}. Redirecting you to your feed…
        </p>
      </div>

      <div v-else>
        <div style="font-size: 48px; margin-bottom: var(--space-4)">❌</div>
        <h3>Verification failed</h3>
        <p class="text-muted" style="margin-top: var(--space-3)">{{ message }}</p>
        <div style="display:flex; flex-direction:column; gap: var(--space-3); margin-top: var(--space-6)">
          <RouterLink to="/login" class="btn btn--primary">Go to login</RouterLink>
          <RouterLink to="/register" class="btn btn--ghost">Create a new account</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter }      from 'vue-router'
import { useAuthStore }   from '@/stores/auth.js'
import { api }            from '@/utils/api.js'
import AppLogo    from '@/components/ui/AppLogo.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'

const router    = useRouter()
const auth      = useAuthStore()
const state     = ref('loading')
const message   = ref('')
const firstname = ref('')

onMounted(async () => {
  const token = new URLSearchParams(window.location.search).get('token')
  if (!token) {
    state.value   = 'error'
    message.value = 'No verification token found in the link. Please check your email and try again.'
    return
  }

  try {
    const res = await api.get(`/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`)
    firstname.value = res.data?.firstname || ''
    state.value = 'success'
    setTimeout(() => router.push('/feed'), 2000)
  } catch (err) {
    state.value   = 'error'
    message.value = err.message || 'The link may have expired. Request a new verification email from the login page.'
  }
})
</script>

<style scoped>
.auth-page       { min-height: 100dvh; display: flex; align-items: center; justify-content: center; background: var(--color-bg-2); padding: var(--space-6) var(--space-4); }
.auth-page__card { background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl); padding: var(--space-8); width: 100%; max-width: 400px; }
.auth-page__logo { display: flex; justify-content: center; margin-bottom: var(--space-6); }
</style>
