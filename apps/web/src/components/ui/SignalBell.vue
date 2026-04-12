<template>
  <button class="signal-bell" @click="$emit('click')" :aria-label="t('signals.title')">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 01-3.46 0"/>
    </svg>
    <span v-if="count > 0" class="signal-bell__badge">{{ count > 99 ? '99+' : count }}</span>
  </button>
</template>

<script setup>
import { t } from '@/utils/i18n.js'
defineProps({ count: { type: Number, default: 0 } })
defineEmits(['click'])
</script>

<style scoped>
.signal-bell          { position: relative; padding: var(--space-2); color: var(--color-text-muted); transition: color var(--transition-fast); }
.signal-bell:hover    { color: var(--color-brand); }
.signal-bell__badge   {
  position: absolute; top: 0; right: 0;
  background: var(--ic-coral); color: #fff;
  font-family: var(--font-mono); font-size: 9px; font-weight: var(--weight-bold);
  border-radius: var(--radius-pill); padding: 1px 4px; min-width: 16px;
  text-align: center; line-height: 14px;
}
</style>
