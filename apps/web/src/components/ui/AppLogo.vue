<template>
  <a href="/" class="app-logo">
    <template v-if="!isMobile">
      <span class="logo-word logo-word--in">{{ t('logo.in') }}</span>
      <span class="logo-word logo-word--connect">{{ t('logo.connect') }}</span>
      <span class="logo-dot" aria-hidden="true"></span>
    </template>
    <template v-else>
      <div class="logo-emblem" aria-label="InConnect">
        <span class="logo-emblem__text">ic</span>
      </div>
    </template>
  </a>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { t } from '@/utils/i18n.js'

const isMobile = ref(false)

function checkWidth() { isMobile.value = window.innerWidth <= 768 }

onMounted(() => { checkWidth(); window.addEventListener('resize', checkWidth) })
onUnmounted(() => window.removeEventListener('resize', checkWidth))
</script>

<style scoped>
.app-logo        { display: flex; align-items: center; gap: 0; text-decoration: none; }
.logo-word       { font-family: var(--font-display); font-size: 22px; line-height: 1; }
.logo-word--in   { font-weight: var(--weight-bold); color: var(--ic-teal-700); }
.logo-word--connect { font-weight: 600; color: var(--color-text); }
.logo-emblem     {
  width: 32px; height: 32px; border-radius: 8px;
  background: var(--ic-teal-700);
  display: flex; align-items: center; justify-content: center;
}
.logo-emblem__text {
  font-family: var(--font-mono); font-size: 12px;
  font-weight: var(--weight-bold); color: #fff; letter-spacing: 0.5px;
}
</style>
