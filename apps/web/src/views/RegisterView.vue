<template>
  <div class="auth-page">
    <div class="auth-page__card">
      <div class="auth-page__logo"><AppLogo /></div>

      <div v-if="success" class="auth-success">
        <div class="auth-success__icon">✉️</div>
        <h3>Check your email</h3>
        <p class="text-muted">
          We sent a verification link to <strong>{{ registeredEmail }}</strong>.
          Click it to activate your account, then log in.
        </p>
        <p class="text-muted" style="margin-top: var(--space-4); font-size: var(--text-sm)">
          Didn't receive it?
          <button class="link-btn" @click="resendVerification" :disabled="resending">
            {{ resending ? 'Sending…' : 'Resend verification email' }}
          </button>
        </p>
        <RouterLink to="/login" class="btn btn--primary btn--full" style="margin-top: var(--space-5)">
          Go to login
        </RouterLink>
      </div>

      <template v-else>
        <div class="step-indicator">
          <span v-for="n in 4" :key="n"
            :class="['step-dot', n === currentStep && 'step-dot--active', n < currentStep && 'step-dot--done']">
          </span>
        </div>
        <StepIdentity v-if="currentStep === 1" :modelValue="data" @next="onStep1" />
        <StepPursuit  v-if="currentStep === 2" :modelValue="data" @next="onStep2" @back="currentStep = 1" />
        <StepSecurity v-if="currentStep === 3" :modelValue="data" @next="onStep3" @back="currentStep = 2" />
        <StepOptional v-if="currentStep === 4" :modelValue="data" :loading="loading"
                      @submit="onSubmit" @back="currentStep = 3" />
      </template>

      <p class="auth-page__switch" v-if="!success">
        Already have an account? <RouterLink to="/login">Log in</RouterLink>
      </p>
    </div>
    <AppToast />
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useUiStore }    from '@/stores/ui.js'
import { api }           from '@/utils/api.js'
import AppLogo      from '@/components/ui/AppLogo.vue'
import AppToast     from '@/components/ui/AppToast.vue'
import StepIdentity from '@/components/auth/StepIdentity.vue'
import StepPursuit  from '@/components/auth/StepPursuit.vue'
import StepSecurity from '@/components/auth/StepSecurity.vue'
import StepOptional from '@/components/auth/StepOptional.vue'

const ui              = useUiStore()
const currentStep     = ref(1)
const loading         = ref(false)
const resending       = ref(false)
const success         = ref(false)
const registeredEmail = ref('')
const data            = reactive({})

function onStep1(fields) { Object.assign(data, fields); currentStep.value = 2 }
function onStep2(fields) { Object.assign(data, fields); currentStep.value = 3 }
function onStep3(fields) { Object.assign(data, fields); currentStep.value = 4 }

async function onSubmit(fields) {
  Object.assign(data, fields)
  loading.value = true

  let primaryPursuitId = null
  try {
    const res = await api.get('/api/v1/site/pursuits')
    const match = (res.data || []).find(p => p.slug === data.pursuitSlug)
    primaryPursuitId = match?.pursuitId || null
  } catch {}

  try {
    await api.post('/api/v1/auth/register', {
      firstname:          data.firstname,
      lastname:           data.lastname,
      username:           data.username,
      email:              data.email,
      password:           data.password,
      telephone:          data.telephone,
      dateOfBirth:        data.dateOfBirth,
      gender:             data.gender || null,
      aiTrainingConsent:  data.aiTrainingConsent || false,
      primaryPursuitId,
      nationality:        data.nationality || null,
      city:               data.city        || null,
    })
    registeredEmail.value = data.email
    success.value = true
  } catch (err) {
    ui.flash(err.message || 'Registration failed. Please try again.', 'error')
  } finally {
    loading.value = false
  }
}

async function resendVerification() {
  resending.value = true
  try {
    await api.post('/api/v1/auth/resend-verification', { email: registeredEmail.value })
    ui.flash('Verification email resent.', 'success')
  } catch {
    ui.flash('Could not resend. Please try again shortly.', 'error')
  } finally {
    resending.value = false
  }
}
</script>

<style scoped>
.auth-page         { min-height: 100dvh; display: flex; align-items: center; justify-content: center; background: var(--color-bg-2); padding: var(--space-6) var(--space-4); }
.auth-page__card   { background: var(--color-bg); border: 1px solid var(--color-border); border-radius: var(--radius-xl); padding: var(--space-8); width: 100%; max-width: 460px; }
.auth-page__logo   { display: flex; justify-content: center; margin-bottom: var(--space-6); }
.step-indicator    { display: flex; justify-content: center; gap: var(--space-2); margin-bottom: var(--space-6); }
.step-dot          { width: 8px; height: 8px; border-radius: 50%; background: var(--color-border-2); transition: all var(--transition-base); }
.step-dot--active  { background: var(--ic-teal-700); transform: scale(1.3); }
.step-dot--done    { background: var(--ic-teal-400); }
.auth-page__switch { text-align: center; font-size: var(--text-sm); color: var(--color-text-muted); margin-top: var(--space-5); }
.auth-page__switch a { color: var(--ic-teal-700); font-weight: var(--weight-medium); }
.auth-success      { text-align: center; padding: var(--space-4) 0; }
.auth-success__icon { font-size: 48px; margin-bottom: var(--space-4); }
.auth-success h3   { margin-bottom: var(--space-3); }
.link-btn          { background: none; border: none; color: var(--ic-teal-700); cursor: pointer; text-decoration: underline; font-size: inherit; padding: 0; }
.link-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
