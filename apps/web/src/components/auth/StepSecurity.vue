<template>
  <div class="auth-step">
    <h3 class="auth-step__title">Security &amp; consent</h3>
    <p class="auth-step__sub">Step 3 of 4</p>

    <div class="field">
      <label class="field__label">Gender</label>
      <div class="gender-row">
        <button
          v-for="opt in genderOptions" :key="opt.value" type="button"
          :class="['gender-btn', form.gender === opt.value && 'gender-btn--active']"
          @mousedown.prevent="form.gender = opt.value"
        >{{ opt.label }}</button>
      </div>
    </div>

    <div class="field">
      <label class="field__label">Phone number</label>
      <div class="phone-row">
        <select v-model="form.dialCode" class="field__input dial-select">
          <option v-for="c in countryCodes" :key="c.dial" :value="c.dial">
            {{ c.flag }} {{ c.dial }}
          </option>
        </select>
        <input
          v-model="form.localPhone"
          class="field__input phone-input"
          :class="{ 'field__input--error': errors.telephone }"
          type="tel"
          :placeholder="phonePlaceholder"
          @blur="validate('telephone')"
          @input="form.localPhone = form.localPhone.replace(/[^\d]/g, '')"
        />
      </div>
      <span class="field__hint">{{ phoneHint }}</span>
      <span class="field__error" v-if="errors.telephone">{{ errors.telephone }}</span>
    </div>

    <div class="field">
      <label class="field__label">
        Date of birth
        <span class="dob-joke">Real age or vibe age? We'll take either 😇</span>
      </label>
      <input
        v-model="form.dateOfBirth"
        class="field__input"
        :class="{ 'field__input--error': errors.dateOfBirth }"
        type="date"
        :max="maxDob"
        :min="minDob"
        @change="validate('dateOfBirth')"
      />
      <span class="field__error" v-if="errors.dateOfBirth">{{ errors.dateOfBirth }}</span>
    </div>

    <div class="field">
      <label class="field__label">Terms &amp; privacy</label>
      <label class="checkbox-row">
        <input v-model="form.termsAccepted" type="checkbox" @change="validate('terms')" />
        <span>
          I agree to the
          <a href="/terms" target="_blank" rel="noopener">Terms and Conditions</a>
          and <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.
        </span>
      </label>
      <span class="field__error" v-if="errors.terms">{{ errors.terms }}</span>
    </div>

    <div class="field">
      <label class="field__label">
        AI training
        <span class="optional-tag">optional</span>
      </label>
      <label class="checkbox-row">
        <input v-model="form.aiTrainingConsent" type="checkbox" />
        <span>
          My activity may help improve InConnect AI features.
          <a href="/ai-policy" target="_blank" rel="noopener">Learn more.</a>
        </span>
      </label>
      <span class="field__hint">You can change this anytime in Controls.</span>
    </div>

    <div class="step-actions">
      <button type="button" class="btn btn--ghost" @click="$emit('back')">← Back</button>
      <button type="button" class="btn btn--primary" @click="next">Continue →</button>
    </div>
  </div>
</template>

<script setup>
import { reactive, computed } from 'vue'

const emit  = defineEmits(['next', 'back'])
const props = defineProps({ modelValue: { type: Object, default: () => ({}) } })

const genderOptions = [
  { label: 'Male',             value: 'Male' },
  { label: 'Female',           value: 'Female' },
  { label: 'Prefer not to say',value: 'Prefer not to say' },
]

const countryCodes = [
  { flag: '🇷🇼', dial: '+250', hint: '78XXXXXXX — 9 digits',  ph: '784000000' },
  { flag: '🇺🇬', dial: '+256', hint: '7XXXXXXXX — 9 digits',  ph: '700000000' },
  { flag: '🇰🇪', dial: '+254', hint: '7XXXXXXXX — 9 digits',  ph: '700000000' },
  { flag: '🇹🇿', dial: '+255', hint: '7XXXXXXXX — 9 digits',  ph: '700000000' },
  { flag: '🇧🇮', dial: '+257', hint: '7XXXXXXXX — 8 digits',  ph: '79000000'  },
  { flag: '🇨🇩', dial: '+243', hint: '8XXXXXXXX — 9 digits',  ph: '810000000' },
  { flag: '🇺🇸', dial: '+1',   hint: '10-digit number',       ph: '2015550000'},
  { flag: '🇬🇧', dial: '+44',  hint: '10-digit number',       ph: '7700900000'},
]

const now    = new Date()
const maxDob = new Date(now.getFullYear() - 7,   now.getMonth(), now.getDate()).toISOString().slice(0, 10)
const minDob = new Date(now.getFullYear() - 120,  now.getMonth(), now.getDate()).toISOString().slice(0, 10)

const form = reactive({
  gender:           props.modelValue?.gender           || 'Prefer not to say',
  dialCode:         props.modelValue?.dialCode         || '+250',
  localPhone:       props.modelValue?.localPhone       || '',
  dateOfBirth:      props.modelValue?.dateOfBirth      || '',
  termsAccepted:    props.modelValue?.termsAccepted    || false,
  aiTrainingConsent:props.modelValue?.aiTrainingConsent|| false,
})

const errors = reactive({ telephone: '', dateOfBirth: '', terms: '' })

const currentCountry = computed(() => countryCodes.find(c => c.dial === form.dialCode) || countryCodes[0])
const phonePlaceholder = computed(() => currentCountry.value.ph)
const phoneHint        = computed(() => `${form.dialCode} + ${currentCountry.value.hint}`)

const fullTelephone = computed(() => {
  const local = form.localPhone.replace(/\D/g, '')
  if (!local) return ''
  if (form.dialCode === '+250') {
    const digits = local.slice(-9)
    return `0${digits}`
  }
  return `${form.dialCode}${local}`
})

function validate(field) {
  if (field === 'telephone') {
    errors.telephone = ''
    const local = form.localPhone.replace(/\D/g, '')
    if (!local || local.length < 8) errors.telephone = 'Enter a valid phone number.'
  }
  if (field === 'dateOfBirth') {
    errors.dateOfBirth = ''
    if (!form.dateOfBirth) { errors.dateOfBirth = 'Date of birth is required.'; return }
    const age = (Date.now() - new Date(form.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)
    if (isNaN(age) || age < 7)   errors.dateOfBirth = 'You must be at least 7 years old.'
    if (age > 120)                errors.dateOfBirth = 'Please enter a valid date of birth.'
  }
  if (field === 'terms') {
    errors.terms = form.termsAccepted ? '' : 'You must accept the Terms and Privacy Policy.'
  }
}

function next() {
  validate('telephone')
  validate('dateOfBirth')
  validate('terms')
  if (Object.values(errors).some(Boolean)) return
  emit('next', {
    gender:            form.gender,
    telephone:         fullTelephone.value,
    dialCode:          form.dialCode,
    localPhone:        form.localPhone,
    dateOfBirth:       form.dateOfBirth,
    termsAccepted:     form.termsAccepted,
    aiTrainingConsent: form.aiTrainingConsent,
  })
}
</script>

<style scoped>
.auth-step__title  { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: var(--weight-bold); margin-bottom: var(--space-1); color: var(--color-text); }
.auth-step__sub    { font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-6); }
.field             { margin-bottom: var(--space-5); }
.gender-row        { display: flex; gap: var(--space-2); flex-wrap: wrap; }
.gender-btn        {
  padding: var(--space-2) var(--space-4); border-radius: var(--radius-pill);
  border: 1.5px solid var(--color-border-2); font-size: var(--text-sm);
  font-family: var(--font-sans); cursor: pointer; background: var(--color-bg);
  color: var(--color-text); transition: border-color 0.1s, background 0.1s, color 0.1s;
}
.gender-btn:hover      { border-color: var(--ic-teal-600); background: var(--ic-teal-50); }
.gender-btn--active    { border-color: var(--ic-teal-700); background: var(--ic-teal-700); color: #fff; font-weight: var(--weight-medium); }
.phone-row         { display: flex; gap: var(--space-2); }
.dial-select       { flex: 0 0 110px; }
.phone-input       { flex: 1; }
.dob-joke          { font-family: var(--font-sans); font-weight: var(--weight-normal); font-size: var(--text-xs); color: var(--color-text-muted); margin-left: var(--space-2); font-style: italic; }
.optional-tag      { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text-faint); margin-left: var(--space-2); font-weight: var(--weight-normal); }
.checkbox-row      { display: flex; align-items: flex-start; gap: var(--space-3); cursor: pointer; font-size: var(--text-sm); line-height: 1.55; }
.checkbox-row input { margin-top: 3px; flex-shrink: 0; accent-color: var(--ic-teal-700); width: 16px; height: 16px; }
.checkbox-row a    { color: var(--ic-teal-700); text-decoration: underline; }
.step-actions      { display: flex; justify-content: space-between; margin-top: var(--space-6); }
</style>
