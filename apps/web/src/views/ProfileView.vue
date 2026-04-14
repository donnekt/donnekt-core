<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <div v-if="loading"><AppSpinner /></div>
        <div v-else-if="profile">
          <div class="profile-header card card--elevated" style="margin-bottom: var(--space-5)">
            <div class="profile-header__avatar">
              <div class="avatar-circle">{{ initials }}</div>
            </div>
            <div class="profile-header__info">
              <h2 style="margin-bottom: 0">{{ profile.firstname }} {{ profile.lastname }}</h2>
              <span class="text-label" style="color: var(--color-text-faint)">@{{ profile.username }}</span>
              <p class="text-muted" v-if="profile.tagline" style="margin-top: var(--space-2)">{{ profile.tagline }}</p>
              <div style="display: flex; gap: var(--space-3); margin-top: var(--space-3); flex-wrap:wrap">
                <span class="badge badge--teal" v-if="profile.pursuitName">{{ profile.pursuitName }}</span>
                <span class="badge badge--slate" v-if="profile.climbName">{{ profile.climbName }}</span>
                <span class="badge badge--slate" v-if="profile.displayUid">{{ profile.displayUid }}</span>
              </div>
            </div>
          </div>

          <div class="card" style="margin-bottom: var(--space-5)">
            <h4 style="margin-bottom: var(--space-4)">Edit profile</h4>
            <div class="field">
              <label class="field__label">Tagline</label>
              <input v-model="edit.tagline" class="field__input" type="text" maxlength="160"
                placeholder="One line that says what you do" />
            </div>
            <div class="field">
              <label class="field__label">Current role</label>
              <input v-model="edit.currentRole" class="field__input" type="text"
                placeholder="e.g. S6 student, Developer, Designer" />
            </div>
            <div class="field">
              <label class="field__label">Strongest skill</label>
              <input v-model="edit.strongestSkill" class="field__input" type="text"
                placeholder="e.g. Python, UI Design" />
            </div>
            <button class="btn btn--primary" @click="saveProfile" :disabled="saving">
              {{ saving ? 'Saving…' : 'Save changes' }}
            </button>
          </div>
        </div>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import AppNav     from '@/components/layout/AppNav.vue'
import AppFooter  from '@/components/layout/AppFooter.vue'
import AppToast   from '@/components/ui/AppToast.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import { api }    from '@/utils/api.js'
import { useUiStore } from '@/stores/ui.js'

const ui      = useUiStore()
const profile = ref(null)
const loading = ref(true)
const saving  = ref(false)
const edit    = reactive({ tagline: '', currentRole: '', strongestSkill: '' })

const initials = computed(() => {
  if (!profile.value) return ''
  return ((profile.value.firstname?.[0] || '') + (profile.value.lastname?.[0] || '')).toUpperCase()
})

onMounted(async () => {
  try {
    const res   = await api.get('/api/v1/users/me')
    profile.value = res.data
    edit.tagline        = res.data.tagline        || ''
    edit.currentRole    = res.data.currentRole    || ''
    edit.strongestSkill = res.data.strongestSkill || ''
  } finally { loading.value = false }
})

async function saveProfile() {
  saving.value = true
  try {
    await api.patch('/api/v1/users/me/profile', { ...edit })
    ui.flash('Profile updated.', 'success')
  } catch (err) {
    ui.flash(err.message || 'Update failed.', 'error')
  } finally { saving.value = false }
}
</script>

<style scoped>
.field            { margin-bottom: var(--space-5); }
.profile-header   { display: flex; gap: var(--space-5); align-items: flex-start; }
.avatar-circle    {
  width: 64px; height: 64px; border-radius: 50%; background: var(--ic-teal-50);
  color: var(--ic-teal-700); display: flex; align-items: center; justify-content: center;
  font-family: var(--font-mono); font-size: var(--text-xl); font-weight: var(--weight-bold);
  flex-shrink: 0;
}
</style>
