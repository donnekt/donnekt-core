<template>
  <div class="auth-step">
    <h3 class="auth-step__title">Create your account</h3>
    <p class="auth-step__sub">Step 1 of 4 — Your identity</p>

    <div class="field-row">
      <div class="field">
        <label class="field__label">First name</label>
        <input
          v-model="form.firstname"
          class="field__input"
          :class="{ 'field__input--error': errors.firstname }"
          type="text"
          placeholder="Ada"
          autocomplete="given-name"
          @blur="validate('firstname'); generateUsername()"
        />
        <span class="field__error" v-if="errors.firstname">{{ errors.firstname }}</span>
      </div>

      <div class="field">
        <label class="field__label">Last name</label>
        <input
          v-model="form.lastname"
          class="field__input"
          :class="{ 'field__input--error': errors.lastname }"
          type="text"
          placeholder="Lovelace"
          autocomplete="family-name"
          @blur="validate('lastname'); generateUsername()"
        />
        <span class="field__error" v-if="errors.lastname">{{ errors.lastname }}</span>
      </div>
    </div>

    <div class="field" v-if="form.username">
      <label class="field__label">Your username</label>
      <div class="username-preview">
        <span class="username-preview__at">@</span>
        <span class="username-preview__val">{{ form.username }}</span>
        <button type="button" class="username-preview__btn" @click="nextVariant" title="Try another">
          ↻ suggest another
        </button>
      </div>
      <span class="field__hint">Auto-generated from your name. Changeable later in Controls.</span>
    </div>

    <div class="field">
      <label class="field__label">Email address</label>
      <input
        v-model="form.email"
        class="field__input"
        :class="{ 'field__input--error': errors.email }"
        type="email"
        placeholder="ada@example.com"
        autocomplete="email"
        @blur="validate('email')"
      />
      <span class="field__error" v-if="errors.email">{{ errors.email }}</span>
    </div>

    <div class="field">
      <label class="field__label">Password</label>
      <div class="password-wrap">
        <input
          v-model="form.password"
          class="field__input"
          :class="{ 'field__input--error': errors.password }"
          :type="showPw ? 'text' : 'password'"
          placeholder="At least 8 characters"
          autocomplete="new-password"
          @blur="validate('password')"
        />
        <button type="button" class="pw-toggle" @click="showPw = !showPw" tabindex="-1">
          {{ showPw ? 'Hide' : 'Show' }}
        </button>
      </div>
      <div class="strength-bar" v-if="form.password">
        <div class="strength-bar__fill" :style="{ width: strength.pct + '%', background: strength.color }"></div>
      </div>
      <span class="field__hint">Min 8 chars · one uppercase · one number</span>
      <span class="field__error" v-if="errors.password">{{ errors.password }}</span>
    </div>

    <button type="button" class="btn btn--primary btn--full" :disabled="!canProceed" @click="next">
      Continue →
    </button>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'

const emit  = defineEmits(['next'])
const props = defineProps({ modelValue: { type: Object, default: () => ({}) } })

const form = reactive({
  firstname: props.modelValue?.firstname || '',
  lastname:  props.modelValue?.lastname  || '',
  username:  props.modelValue?.username  || '',
  email:     props.modelValue?.email     || '',
  password:  props.modelValue?.password  || '',
})

const errors      = reactive({ firstname: '', lastname: '', email: '', password: '' })
const showPw      = ref(false)
const variantIdx  = ref(0)

function slug(s) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)
}

const VARIANTS = [
  (f, l) => `${f}_${l}`,
  (f, l) => `${f}${l}`,
  (f, l) => `${f}.${l}`,
  (f, l) => `${l}_${f}`,
  (f, l) => `${f}_${l}21`,
  (f, l) => `${f}${l}07`,
  (f, l) => `${f}_${l}99`,
  (f, l) => `the_${f}${l}`,
]

function generateUsername() {
  const f = slug(form.firstname)
  const l = slug(form.lastname)
  if (!f && !l) return
  variantIdx.value = 0
  form.username = VARIANTS[0](f || l, l || f)
}

function nextVariant() {
  const f = slug(form.firstname)
  const l = slug(form.lastname)
  if (!f && !l) return
  variantIdx.value = (variantIdx.value + 1) % VARIANTS.length
  form.username = VARIANTS[variantIdx.value](f || l, l || f)
}

const strength = computed(() => {
  const p = form.password
  let s = 0
  if (p.length >= 8)           s += 25
  if (/[A-Z]/.test(p))        s += 25
  if (/[0-9]/.test(p))        s += 25
  if (/[^A-Za-z0-9]/.test(p)) s += 25
  const color = s <= 25 ? 'var(--ic-coral)' : s <= 50 ? 'var(--ic-amber)' : s <= 75 ? 'var(--ic-teal-400)' : 'var(--ic-success)'
  return { pct: s, color }
})

const canProceed = computed(() =>
  form.firstname.trim() &&
  form.lastname.trim() &&
  form.username.trim() &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
  form.password.length >= 8 &&
  /[A-Z]/.test(form.password) &&
  /[0-9]/.test(form.password)
)

function validate(field) {
  errors[field] = ''
  if (field === 'firstname' && !form.firstname.trim()) errors.firstname = 'First name is required.'
  if (field === 'lastname'  && !form.lastname.trim())  errors.lastname  = 'Last name is required.'
  if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    errors.email = 'A valid email address is required.'
  if (field === 'password') {
    if (form.password.length < 8)          errors.password = 'At least 8 characters required.'
    else if (!/[A-Z]/.test(form.password)) errors.password = 'Include at least one uppercase letter.'
    else if (!/[0-9]/.test(form.password)) errors.password = 'Include at least one number.'
  }
}

function next() {
  ;['firstname', 'lastname', 'email', 'password'].forEach(validate)
  if (Object.values(errors).some(Boolean)) return
  if (!form.username) generateUsername()
  emit('next', { ...form })
}
</script>

<style scoped>
.auth-step__title   { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: var(--weight-bold); margin-bottom: var(--space-1); color: var(--color-text); }
.auth-step__sub     { font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-6); }
.field-row          { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
.field              { margin-bottom: var(--space-5); }
.password-wrap      { position: relative; }
.password-wrap .field__input { padding-right: 68px; }
.pw-toggle          {
  position: absolute; right: var(--space-3); top: 50%; transform: translateY(-50%);
  font-size: var(--text-xs); color: var(--color-text-muted);
  font-family: var(--font-mono); background: none; border: none; cursor: pointer; padding: 2px 4px;
}
.pw-toggle:hover    { color: var(--ic-teal-700); }
.strength-bar       { height: 3px; background: var(--color-border); border-radius: 2px; margin-top: var(--space-2); overflow: hidden; }
.strength-bar__fill { height: 100%; border-radius: 2px; transition: width 0.3s, background 0.3s; }
.username-preview   {
  display: flex; align-items: center; gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background: var(--ic-teal-50); border: 1.5px solid var(--ic-teal-200); border-radius: var(--radius-md);
}
.username-preview__at  { font-family: var(--font-mono); font-weight: var(--weight-bold); color: var(--ic-teal-700); }
.username-preview__val { font-family: var(--font-mono); font-size: var(--text-sm); font-weight: var(--weight-medium); color: var(--ic-teal-700); flex: 1; }
.username-preview__btn {
  font-family: var(--font-mono); font-size: var(--text-xs); color: var(--ic-teal-600);
  background: none; border: none; cursor: pointer; white-space: nowrap; padding: 2px 4px;
}
.username-preview__btn:hover { color: var(--ic-teal-800); text-decoration: underline; }
@media (max-width: 420px) { .field-row { grid-template-columns: 1fr; } }
</style>
