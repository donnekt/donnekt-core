<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2>Insights</h2>
        <div v-if="loading"><AppSpinner /></div>
        <div v-else-if="!insights.length">
          <p class="text-muted">No insights published yet.</p>
        </div>
        <div v-else class="insights-list">
          <div v-for="i in insights" :key="i.insightId" class="card card--hover" style="margin-bottom: var(--space-4)">
            <span class="text-label" style="color: var(--color-text-faint)">
              {{ new Date(i.publishedAt).toLocaleDateString('en-RW') }}
            </span>
            <h4 style="margin-top: var(--space-2)">{{ i.title }}</h4>
            <p class="text-muted">{{ i.excerpt }}</p>
          </div>
        </div>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppNav     from '@/components/layout/AppNav.vue'
import AppFooter  from '@/components/layout/AppFooter.vue'
import AppToast   from '@/components/ui/AppToast.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import { api }    from '@/utils/api.js'

const insights = ref([])
const loading  = ref(true)

onMounted(async () => {
  try {
    const res   = await api.get('/api/v1/site/insights')
    insights.value = res.data || []
  } catch {} finally { loading.value = false }
})
</script>
