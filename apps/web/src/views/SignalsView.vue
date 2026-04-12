<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <div class="signals-header">
          <h2>{{ t('signals.title') }}</h2>
          <button class="btn btn--ghost btn--sm" @click="signals.markAllRead()">{{ t('signals.markAll') }}</button>
        </div>
        <div v-if="!signals.signals.length" class="signals-empty">
          <p>{{ t('signals.empty') }}</p>
        </div>
        <div v-else class="signals-list">
          <div
            v-for="s in signals.signals" :key="s.signalId"
            :class="['card', 'signal-item', !s.isRead && 'signal-item--unread']"
            @click="signals.markRead(s.signalId)"
          >
            <p class="signal-item__title">{{ s.title }}</p>
            <p class="text-muted" v-if="s.body">{{ s.body }}</p>
          </div>
        </div>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { onMounted }       from 'vue'
import { useSignalStore }  from '@/stores/signals.js'
import AppNav    from '@/components/layout/AppNav.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AppToast  from '@/components/ui/AppToast.vue'
import { t }     from '@/utils/i18n.js'

const signals = useSignalStore()
onMounted(() => signals.fetchSignals())
</script>

<style scoped>
.signals-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-5); }
.signals-list   { display: flex; flex-direction: column; gap: var(--space-3); }
.signals-empty  { padding: var(--space-10); text-align: center; }
.signal-item    { cursor: pointer; transition: box-shadow var(--transition-fast); }
.signal-item--unread { border-left: 3px solid var(--ic-teal-700); }
.signal-item__title  { font-weight: var(--weight-medium); margin-bottom: var(--space-1); }
</style>
