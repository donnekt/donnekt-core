<template>
  <div v-if="show" class="announcement-banner" :class="`announcement-banner--${announcement.bgColor || 'teal'}`">
    <p>
      {{ announcement.message }}
      <a v-if="announcement.linkUrl" :href="announcement.linkUrl" class="announcement-banner__link">
        {{ announcement.linkText }}
      </a>
    </p>
    <button @click="dismiss" class="announcement-banner__close" aria-label="Dismiss">✕</button>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({ announcement: Object })
const show  = ref(false)

onMounted(() => {
  const key = `ic_dismissed_announcement_${props.announcement?.announcementId}`
  show.value = !localStorage.getItem(key)
})

function dismiss() {
  const key = `ic_dismissed_announcement_${props.announcement?.announcementId}`
  localStorage.setItem(key, '1')
  show.value = false
}
</script>

<style scoped>
.announcement-banner {
  display: flex; align-items: center; justify-content: center; gap: var(--space-4);
  padding: var(--space-3) var(--space-6); font-size: var(--text-sm);
  position: relative;
}
.announcement-banner--teal  { background: var(--ic-teal-700); color: #fff; }
.announcement-banner--amber { background: var(--ic-amber);    color: #fff; }
.announcement-banner__link  { text-decoration: underline; margin-left: var(--space-2); font-weight: var(--weight-medium); }
.announcement-banner__close { position: absolute; right: var(--space-4); background: none; border: none; color: inherit; opacity: 0.7; cursor: pointer; font-size: var(--text-base); }
.announcement-banner__close:hover { opacity: 1; }
</style>
