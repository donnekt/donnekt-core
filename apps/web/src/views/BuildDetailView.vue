<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <div v-if="loading"><AppSpinner /></div>
        <div v-else-if="build" class="card">
          <div style="margin-bottom: var(--space-4)">
            <span class="badge badge--teal">{{ build.buildType }}</span>
            <span class="badge badge--slate" v-if="build.realmName" style="margin-left: var(--space-2)">{{ build.realmName }}</span>
          </div>
          <h2>{{ build.title }}</h2>
          <p class="text-muted" style="margin-top: var(--space-2)">by @{{ build.username }}</p>
          <p style="margin-top: var(--space-5); line-height:1.7">{{ build.description }}</p>
          <div style="margin-top: var(--space-6); display:flex; gap: var(--space-3); flex-wrap:wrap">
            <button class="btn btn--outline btn--sm" v-for="r in ['fire','nod','vibe','build']" :key="r"
              @click="react(r)">{{ r }}</button>
          </div>
        </div>
        <div v-else><p class="text-muted">Build not found.</p></div>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute }   from 'vue-router'
import AppNav     from '@/components/layout/AppNav.vue'
import AppFooter  from '@/components/layout/AppFooter.vue'
import AppToast   from '@/components/ui/AppToast.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import { api }    from '@/utils/api.js'
import { useUiStore } from '@/stores/ui.js'

const route  = useRoute()
const ui     = useUiStore()
const build  = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await api.get(`/api/v1/builds/${route.params.id}`)
    build.value = res.data
  } finally { loading.value = false }
})

async function react(type) {
  try {
    const res = await api.post(`/api/v1/builds/${route.params.id}/react`, { reactionType: type })
    ui.flash(res.message, 'info')
  } catch (err) { ui.flash(err.message || 'Failed.', 'error') }
}
</script>
