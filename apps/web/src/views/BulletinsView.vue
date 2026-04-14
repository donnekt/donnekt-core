<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2>Bulletins</h2>
        <div v-if="loading"><AppSpinner /></div>
        <div v-else-if="!bulletins.length">
          <p class="text-muted">No bulletins at this time.</p>
        </div>
        <div v-else class="bulletins-list">
          <div v-for="b in bulletins" :key="b.bulletinId" class="card" style="margin-bottom: var(--space-4)">
            <h4>{{ b.title }}</h4>
            <p class="text-muted">{{ b.body }}</p>
            <span class="text-label" style="margin-top: var(--space-3); display:block">
              {{ new Date(b.publishedAt).toLocaleDateString('en-RW') }}
            </span>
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

const bulletins = ref([])
const loading   = ref(true)

onMounted(async () => {
  try {
    const res   = await api.get('/api/v1/site/bulletins')
    bulletins.value = res.data || []
  } catch {} finally { loading.value = false }
})
</script>
