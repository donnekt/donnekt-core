<template>
  <nav class="app-nav">
    <AppLogo class="app-nav__logo" />

    <div class="app-nav__links" v-if="!isMobile">
      <RouterLink to="/feed"      class="nav-link">{{ t('nav.feed') }}</RouterLink>
      <RouterLink to="/builds"    class="nav-link">{{ t('nav.builds') }}</RouterLink>
      <RouterLink to="/realms"    class="nav-link">{{ t('nav.realms') }}</RouterLink>
      <RouterLink to="/faqtor"    class="nav-link">{{ t('nav.faqtor') }}</RouterLink>
      <RouterLink to="/launchpads" class="nav-link">{{ t('nav.launchpads') }}</RouterLink>
    </div>

    <div class="app-nav__right">
      <template v-if="auth.isAuthenticated">
        <SignalBell :count="signalCount" @click="router.push('/signals')" />
        <RouterLink to="/profile" class="nav-avatar">
          <img v-if="auth.user?.avatarUrl" :src="auth.user.avatarUrl" :alt="auth.user.username" class="nav-avatar__img" />
          <span v-else class="nav-avatar__initials">{{ initials }}</span>
        </RouterLink>
      </template>
      <template v-else>
        <RouterLink to="/login"    class="btn btn--ghost btn--sm">{{ t('nav.login') }}</RouterLink>
        <RouterLink to="/register" class="btn btn--primary btn--sm">{{ t('nav.register') }}</RouterLink>
      </template>

      <button class="nav-icon-btn" @click="ui.toggleLeft()"  :aria-label="t('nav.toggleLeft')">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>
    </div>
  </nav>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter }    from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useUiStore }   from '@/stores/ui.js'
import { useSignalStore } from '@/stores/signals.js'
import AppLogo    from '@/components/ui/AppLogo.vue'
import SignalBell from '@/components/ui/SignalBell.vue'
import { t } from '@/utils/i18n.js'

const router  = useRouter()
const auth    = useAuthStore()
const ui      = useUiStore()
const signals = useSignalStore()

const isMobile = ref(false)
const signalCount = computed(() => signals.unreadCount)
const initials    = computed(() => {
  if (!auth.user) return ''
  return ((auth.user.firstname?.[0] || '') + (auth.user.lastname?.[0] || '')).toUpperCase()
})

function checkWidth() { isMobile.value = window.innerWidth <= 768 }
onMounted(() => {
  checkWidth()
  window.addEventListener('resize', checkWidth)
  if (auth.isAuthenticated) signals.fetchUnreadCount()
})
onUnmounted(() => window.removeEventListener('resize', checkWidth))
</script>

<style scoped>
.nav-link {
  font-family: var(--font-sans); font-size: var(--text-sm); font-weight: var(--weight-medium);
  color: var(--color-text-muted); transition: color var(--transition-fast); padding: var(--space-1) 0;
}
.nav-link:hover, .nav-link.router-link-active { color: var(--color-brand); }
.nav-icon-btn  { padding: var(--space-2); color: var(--color-text-muted); }
.nav-icon-btn:hover { color: var(--color-brand); }
.nav-avatar    { display: flex; }
.nav-avatar__img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; }
.nav-avatar__initials {
  width: 32px; height: 32px; border-radius: 50%;
  background: var(--ic-teal-50); color: var(--ic-teal-700);
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-mono); font-size: var(--text-xs); font-weight: var(--weight-bold);
}
</style>
