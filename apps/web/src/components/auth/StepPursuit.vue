<template>
  <div class="auth-step">
    <h3 class="auth-step__title">What brings you here?</h3>
    <p class="auth-step__sub">Step 2 of 4 — Choose your primary pursuit</p>

    <div class="pursuit-grid">
      <button
        v-for="p in pursuits"
        :key="p.slug"
        type="button"
        :class="['pursuit-card', selected === p.slug && 'pursuit-card--active']"
        @mousedown.prevent="selected = p.slug"
      >
        <span class="pursuit-card__icon" aria-hidden="true">{{ p.icon }}</span>
        <span class="pursuit-card__name">{{ p.name }}</span>
        <span class="pursuit-card__desc">{{ p.description }}</span>
      </button>
    </div>

    <span class="field__error" v-if="triedNext && !selected">Please choose a pursuit to continue.</span>

    <div class="step-actions">
      <button type="button" class="btn btn--ghost" @click="$emit('back')">← Back</button>
      <button type="button" class="btn btn--primary" :disabled="!selected" @click="next">Continue →</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '@/utils/api.js'

const emit  = defineEmits(['next', 'back'])
const props = defineProps({ modelValue: { type: Object, default: () => ({}) } })

const selected  = ref(props.modelValue?.pursuitSlug || '')
const triedNext = ref(false)

const pursuits = ref([
  { slug: 'nektlearn', name: 'Nektlearn',  description: 'Structured ICT learning, your pace',     icon: '📚' },
  { slug: 'launchpad', name: 'Launchpad',  description: 'Career, internships, job readiness',      icon: '🚀' },
  { slug: 'diskovery', name: 'Diskovery',  description: 'Explore, discover, find your niche',      icon: '🔍' },
  { slug: 'crearts',   name: 'Crearts',    description: 'Creative arts, design, visual builds',    icon: '🎨' },
  { slug: 'tekora',    name: 'Tekora',     description: 'Curious and undecided — all welcome',     icon: '✨' },
])

onMounted(async () => {
  try {
    const res = await api.get('/api/v1/site/pursuits')
    if (res.data?.length) {
      const icons = { nektlearn: '📚', launchpad: '🚀', diskovery: '🔍', crearts: '🎨', tekora: '✨' }
      pursuits.value = res.data.map(p => ({ ...p, icon: icons[p.slug] || '⚡' }))
    }
  } catch {}
})

function next() {
  triedNext.value = true
  if (!selected.value) return
  emit('next', { pursuitSlug: selected.value })
}
</script>

<style scoped>
.auth-step__title  { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: var(--weight-bold); margin-bottom: var(--space-1); color: var(--color-text); }
.auth-step__sub    { font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-6); }
.pursuit-grid      { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); margin-bottom: var(--space-5); }
.pursuit-card      {
  display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2);
  padding: var(--space-4); text-align: left; cursor: pointer;
  border: 2px solid var(--color-border-2); border-radius: var(--radius-md);
  background: var(--color-bg);
  transition: border-color 0.1s ease, background 0.1s ease;
}
.pursuit-card:hover            { border-color: var(--ic-teal-600); background: var(--ic-teal-50); }
.pursuit-card--active          { border-color: var(--ic-teal-700); background: var(--ic-teal-700); }
.pursuit-card--active .pursuit-card__name { color: #fff; font-weight: var(--weight-bold); }
.pursuit-card--active .pursuit-card__desc { color: rgba(255,255,255,0.82); }
.pursuit-card__icon { font-size: 22px; line-height: 1; }
.pursuit-card__name { font-family: var(--font-sans); font-size: var(--text-sm); font-weight: var(--weight-medium); color: var(--color-text); }
.pursuit-card__desc { font-size: var(--text-xs); color: var(--color-text-muted); line-height: 1.4; }
.step-actions      { display: flex; justify-content: space-between; margin-top: var(--space-4); }
@media (max-width: 460px) { .pursuit-grid { grid-template-columns: 1fr; } }
</style>
