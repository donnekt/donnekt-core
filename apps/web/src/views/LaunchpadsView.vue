<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2>{{ t('launchpads.title') }}</h2>
        <div v-if="loading"><AppSpinner /></div>
        <div v-else class="launchpad-list">
          <div v-for="l in listings" :key="l.listingId" class="card card--hover launchpad-card">
            <div class="launchpad-card__meta">
              <span class="badge badge--teal">{{ l.pursuitSlug }}</span>
              <span class="badge badge--slate" v-if="l.mode">{{ l.mode }}</span>
              <span class="text-label" v-if="l.seatsAvailable !== null">
                {{ l.seatsAvailable }} {{ t('launchpads.seatsLeft') }}
              </span>
            </div>
            <h4>{{ l.title }}</h4>
            <p class="text-muted">{{ l.description }}</p>
            <div class="launchpad-card__footer">
              <span class="text-stat" style="font-size: var(--text-base)">
                {{ l.price > 0 ? formatPrice(l.price, l.currency) : t('launchpads.free') }}
              </span>
              <span class="text-label" v-if="l.durationWeeks">{{ l.durationWeeks }}w</span>
              <RouterLink :to="`/launchpads/${l.listingId}`" class="btn btn--primary btn--sm">
                {{ t('launchpads.viewDetails') }}
              </RouterLink>
            </div>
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
import { t }      from '@/utils/i18n.js'
import { formatPrice } from '@inconnect/shared/utils'

const listings = ref([])
const loading  = ref(true)

onMounted(async () => {
  try {
    const res  = await api.get('/api/v1/launchpads?limit=20')
    listings.value = res.data || []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.launchpad-list       { display: flex; flex-direction: column; gap: var(--space-4); }
.launchpad-card__meta { display: flex; gap: var(--space-3); flex-wrap: wrap; margin-bottom: var(--space-3); }
.launchpad-card__footer { display: flex; align-items: center; gap: var(--space-4); margin-top: var(--space-4); flex-wrap: wrap; }
</style>
