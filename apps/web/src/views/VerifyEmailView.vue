<template>
  <main class="main-content" style="padding-top: 80px; text-align: center">
    <div v-if="state === 'loading'">
      <p>{{ t('verify.verifying') }}</p>
    </div>
    <div v-else-if="state === 'success'">
      <h2>{{ t('verify.success') }}</h2>
      <p>{{ t('verify.redirect') }}</p>
    </div>
    <div v-else>
      <h2>{{ t('verify.failed') }}</h2>
      <p>{{ message }}</p>
      <a href="/login">{{ t('verify.backToLogin') }}</a>
    </div>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter }       from 'vue-router'
import { useAuthStore }    from '@/stores/auth.js'
import { api }             from '@/utils/api.js'
import { t }               from '@/utils/i18n.js'

const router = useRouter()
const auth   = useAuthStore()
const state   = ref('loading')
const message = ref('')

onMounted(async () => {
  const token = new URLSearchParams(window.location.search).get('token')
  if (!token) { state.value = 'error'; message.value = 'No token found.'; return }

  try {
    const res = await api.get(`/api/v1/auth/verify-email?token=${token}`)
    state.value = 'success'
    setTimeout(() => router.push('/feed'), 2000)
  } catch (err) {
    state.value = 'error'
    message.value = err.message || 'Verification failed.'
  }
})
</script>
