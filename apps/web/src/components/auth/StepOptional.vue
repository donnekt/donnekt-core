<template>
  <div class="auth-step">
    <h3 class="auth-step__title">Almost done!</h3>
    <p class="auth-step__sub">Step 4 of 4 — Optional enrichment</p>
    <p class="step-note">This step is optional. Everything here can be added later from Controls.</p>

    <div class="field">
      <label class="field__label">City</label>
      <input v-model="form.city" class="field__input" type="text" placeholder="Kigali" autocomplete="address-level2" />
    </div>

    <div class="field">
      <label class="field__label">Nationality</label>
      <select v-model="form.nationality" class="field__input">
        <option value="">— Select —</option>
        <option v-for="n in nationalities" :key="n.id" :value="n.id">{{ n.name }}</option>
      </select>
    </div>

    <div class="field">
      <label class="field__label">Current role or stage</label>
      <input v-model="form.currentRole" class="field__input" type="text"
        placeholder="e.g. S6 student, Developer, Designer" />
    </div>

    <div class="field">
      <label class="field__label">Strongest skill</label>
      <input v-model="form.strongestSkill" class="field__input" type="text"
        placeholder="e.g. Python, UI Design, Networking" />
    </div>

    <div class="step-actions">
      <button type="button" class="btn btn--ghost" @click="$emit('back')">← Back</button>
      <button type="button" class="btn btn--primary" :disabled="loading" @click="submit">
        <span v-if="loading">Creating account…</span>
        <span v-else>Create my account →</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { api } from '@/utils/api.js'

const emit  = defineEmits(['submit', 'back'])
const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  loading:    { type: Boolean, default: false },
})

const form = reactive({
  city:          props.modelValue?.city          || '',
  nationality:   props.modelValue?.nationality   || '',
  currentRole:   props.modelValue?.currentRole   || '',
  strongestSkill:props.modelValue?.strongestSkill|| '',
})

const nationalities = ref([
  { id: 1,  name: 'Rwandan'     },
  { id: 2,  name: 'Ugandan'     },
  { id: 3,  name: 'Kenyan'      },
  { id: 4,  name: 'Tanzanian'   },
  { id: 5,  name: 'Burundian'   },
  { id: 6,  name: 'Congolese'   },
  { id: 7,  name: 'American'    },
  { id: 8,  name: 'British'     },
])

onMounted(async () => {
  try {
    const res = await api.get('/api/v1/site/nationalities')
    if (res.data?.length) nationalities.value = res.data
  } catch {}
})

function submit() {
  emit('submit', { ...form })
}
</script>

<style scoped>
.auth-step__title { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: var(--weight-bold); margin-bottom: var(--space-1); color: var(--color-text); }
.auth-step__sub   { font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-2); }
.step-note        { font-size: var(--text-sm); color: var(--color-text-faint); margin-bottom: var(--space-6); padding: var(--space-3) var(--space-4); background: var(--color-bg-2); border-radius: var(--radius-md); }
.field            { margin-bottom: var(--space-5); }
.step-actions     { display: flex; justify-content: space-between; margin-top: var(--space-6); }
</style>
