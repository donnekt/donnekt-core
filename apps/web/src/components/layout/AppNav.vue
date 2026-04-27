<template>
  <nav class="app-nav">
    <AppLogo class="app-nav__logo" />

    <div class="app-nav__links" :class="{ 'app-nav__links--open': menuOpen }">
      <RouterLink to="/feed" class="nav-link" @click="menuOpen = false">{{ t('nav.feed') }}</RouterLink>
      <RouterLink to="/builds" class="nav-link" @click="menuOpen = false">{{ t('nav.builds') }}</RouterLink>
      <RouterLink to="/realms" class="nav-link" @click="menuOpen = false">{{ t('nav.realms') }}</RouterLink>
      <RouterLink to="/faqtor" class="nav-link" @click="menuOpen = false">{{ t('nav.faqtor') }}</RouterLink>
      <RouterLink to="/launchpads" class="nav-link" @click="menuOpen = false">{{ t('nav.launchpads') }}</RouterLink>
    </div>

    <div class="app-nav__right">
      <template v-if="auth.isAuthenticated">
        <SignalBell :count="signals.unreadCount" @click="router.push('/signals')" />
        <RouterLink to="/profile" class="nav-avatar" @click="menuOpen = false">
          <img v-if="auth.user?.avatarUrl" :src="auth.user.avatarUrl" :alt="auth.user.username"
            class="nav-avatar__img" />
          <span v-else class="nav-avatar__initials">{{ initials }}</span>
        </RouterLink>
        <button class="btn btn--ghost btn--sm nav-logout" @click="handleLogout">Sign out</button>
      </template>
      <template v-else>
        <RouterLink to="/login" class="btn btn--ghost btn--sm">{{ t('nav.login') }}</RouterLink>
        <RouterLink to="/register" class="btn btn--primary btn--sm">{{ t('nav.register') }}</RouterLink>
      </template>

      <button class="nav-hamburger" @click="menuOpen = !menuOpen" :aria-label="t('nav.toggleLeft')">
        <span class="hamburger-bar" :class="{ open: menuOpen }"></span>
        <span class="hamburger-bar" :class="{ open: menuOpen }"></span>
        <span class="hamburger-bar" :class="{ open: menuOpen }"></span>
      </button>
    </div>

    <div class="nav-backdrop" v-if="menuOpen" @click="menuOpen = false"></div>
  </nav>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useUiStore } from '@/stores/ui.js'
import { useSignalStore } from '@/stores/signals.js'
import AppLogo from '@/components/ui/AppLogo.vue'
import SignalBell from '@/components/ui/SignalBell.vue'
import { t } from '@/utils/i18n.js'

const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const signals = useSignalStore()
const menuOpen = ref(false)

const initials = computed(() => {
  if (!auth.user) return ''
  return ((auth.user.firstname?.[0] || '') + (auth.user.lastname?.[0] || '')).toUpperCase()
})

function onKey(e) { if (e.key === 'Escape') menuOpen.value = false }
onMounted(() => {
  window.addEventListener('keydown', onKey)
  if (auth.isAuthenticated) signals.fetchUnreadCount()
})
onUnmounted(() => window.removeEventListener('keydown', onKey))

async function handleLogout() {
  menuOpen.value = false
  await auth.logout()
  router.push('/')
}

</script>

<style scoped>
.app-nav {
  position: sticky;
  top: 0;
  height: var(--nav-height);
  z-index: var(--z-nav);
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  padding: 0 var(--space-5);
  gap: var(--space-4);
}

.app-nav__logo {
  flex: 0 0 auto;
}

.app-nav__links {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--space-5);
}

.app-nav__right {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

.nav-link {
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
  white-space: nowrap;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--color-brand);
}

.nav-avatar {
  display: flex;
  align-items: center;
}

.nav-avatar__img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.nav-avatar__initials {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--ic-teal-50);
  color: var(--ic-teal-700);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

.nav-hamburger {
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: var(--space-2);
  background: none;
  border: none;
  cursor: pointer;
}

.hamburger-bar {
  display: block;
  width: 22px;
  height: 2px;
  background: var(--color-text);
  border-radius: 2px;
  transition: all 0.25s ease;
}

@media (max-width: 768px) {
  .nav-hamburger {
    display: flex;
  }

  .app-nav__links {
    position: fixed;
    top: var(--nav-height);
    left: 0;
    right: 0;
    background: var(--color-bg);
    border-bottom: 1px solid var(--color-border);
    flex-direction: column;
    align-items: flex-start;
    padding: var(--space-5) var(--space-6);
    gap: var(--space-1);
    transform: translateY(-110%);
    opacity: 0;
    transition: transform 0.25s ease, opacity 0.2s ease;
    z-index: var(--z-overlay);
    pointer-events: none;
  }

  .app-nav__links--open {
    transform: translateY(0);
    opacity: 1;
    pointer-events: all;
  }

  .nav-link {
    font-size: var(--text-base);
    padding: var(--space-3) 0;
    width: 100%;
    border-bottom: 1px solid var(--color-border);
  }

  .nav-link:last-child {
    border-bottom: none;
  }
}

.nav-backdrop {
  position: fixed;
  inset: 0;
  top: var(--nav-height);
  background: rgba(0, 0, 0, 0.25);
  z-index: calc(var(--z-overlay) - 1);
}
</style>
