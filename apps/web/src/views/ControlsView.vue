<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2 style="margin-bottom: var(--space-6)">Controls</h2>

        <section class="card" style="margin-bottom: var(--space-5)">
          <h4 style="margin-bottom: var(--space-4)">Preferences</h4>

          <div class="field">
            <label class="field__label">Language</label>
            <select v-model="controls.language" class="field__input" @change="save('language')">
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="sw">Kiswahili</option>
              <option value="rw">Kinyarwanda</option>
              <option value="de">Deutsch</option>
            </select>
          </div>

          <div class="field">
            <label class="field__label">Notification channel</label>
            <select v-model="controls.notifChannel" class="field__input" @change="save('notifChannel')">
              <option value="email">Email only</option>
              <option value="sms">SMS only</option>
              <option value="both">Email and SMS</option>
              <option value="none">None</option>
            </select>
          </div>
        </section>

        <section class="card" style="margin-bottom: var(--space-5)">
          <h4 style="margin-bottom: var(--space-4)">Privacy</h4>

          <label class="checkbox-row" style="margin-bottom: var(--space-4)">
            <input v-model="controls.aiTrainingConsent" type="checkbox" @change="save('aiTrainingConsent')"
                   style="accent-color: var(--ic-teal-700)" />
            <div>
              <span style="font-weight: var(--weight-medium); font-size: var(--text-sm)">AI training consent</span>
              <p class="text-muted" style="font-size: var(--text-xs); margin-top: 2px">
                Allow your activity to help improve InConnect AI features.
                <RouterLink to="/ai-policy" style="color: var(--ic-teal-700)">Learn more.</RouterLink>
              </p>
            </div>
          </label>

          <button class="btn btn--outline btn--sm" @click="requestDataAccess">
            Request my data (GDPR / Law 058/2021)
          </button>
        </section>

        <div class="auth-notice" :class="saved ? 'auth-notice--success' : 'auth-notice--error'" v-if="saveMessage">
          {{ saveMessage }}
        </div>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import AppNav    from '@/components/layout/AppNav.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AppToast  from '@/components/ui/AppToast.vue'
import { api }   from '@/utils/api.js'
import { useUiStore } from '@/stores/ui.js'

const ui          = useUiStore()
const controls    = reactive({ language: 'en', notifChannel: 'email', aiTrainingConsent: false })
const saveMessage = ref('')
const saved       = ref(false)

onMounted(async () => {
  try {
    const res = await api.get('/api/v1/users/me')
    if (res.data) {
      controls.language          = res.data.language          || 'en'
      controls.notifChannel      = res.data.notifChannel      || 'email'
      controls.aiTrainingConsent = res.data.aiTrainingConsent || false
    }
  } catch {}
})

async function save(field) {
  try {
    await api.patch('/api/v1/users/me/controls', { [field]: controls[field] })
    saveMessage.value = 'Saved.'
    saved.value = true
  } catch (err) {
    saveMessage.value = err.message || 'Failed to save.'
    saved.value = false
  }
  setTimeout(() => { saveMessage.value = '' }, 3000)
}

async function requestDataAccess() {
  try {
    await api.post('/api/v1/users/me/data-request', { requestType: 'access' })
    ui.flash('Data access request submitted. We will respond within 30 days.', 'success')
  } catch (err) {
    ui.flash(err.message || 'Request failed.', 'error')
  }
}
</script>

<style scoped>
.field         { margin-bottom: var(--space-5); }
.checkbox-row  { display: flex; align-items: flex-start; gap: var(--space-3); cursor: pointer; }
.auth-notice   { padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); font-size: var(--text-sm); margin-top: var(--space-4); }
.auth-notice--success { background: var(--ic-teal-50); color: var(--ic-teal-800); border: 1px solid var(--ic-teal-200); }
.auth-notice--error   { background: var(--ic-coral-light); color: var(--ic-coral); border: 1px solid var(--ic-coral); }
</style>
