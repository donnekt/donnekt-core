<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2 style="margin-bottom: var(--space-6)">Launchpads</h2>
        <div v-if="loading" style="display:flex; justify-content:center; padding: var(--space-10)">
          <AppSpinner />
        </div>
        <div v-else-if="!listings.length">
          <p class="text-muted">No Launchpads available right now. Check back soon.</p>
        </div>
        <div v-else class="launchpad-list">
          <div v-for="l in listings" :key="l.listingId" class="card card--hover launchpad-card">
            <div class="launchpad-card__meta">
              <span class="badge badge--teal">{{ l.pursuitSlug || l.pursuitName }}</span>
              <span class="badge badge--slate" v-if="l.mode">{{ l.mode }}</span>
              <span class="text-label" v-if="l.seatsAvailable > 0">
                {{ l.seatsAvailable }} seat{{ l.seatsAvailable !== 1 ? 's' : '' }} left
              </span>
              <span class="text-label" style="color: var(--ic-coral)" v-else-if="l.seatsAvailable === 0">Full</span>
            </div>
            <h4>{{ l.title }}</h4>
            <p class="text-muted" v-if="l.description" style="margin-top: var(--space-2); margin-bottom: var(--space-3)">
              {{ l.description }}
            </p>
            <div class="launchpad-card__footer">
              <strong class="launchpad-price">
                {{ l.price > 0 ? fmtPrice(l.price, l.currency) : 'Free' }}
              </strong>
              <span class="text-label" v-if="l.durationWeeks">{{ l.durationWeeks }} weeks</span>
              <span class="badge badge--teal" v-if="l.hasCertificate">Certificate</span>
              <RouterLink :to="`/launchpads/${l.listingId}`" class="btn btn--primary btn--sm">
                View details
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

const listings = ref([])
const loading  = ref(true)

function fmtPrice(amount, currency = 'RWF') {
  return `${Number(amount).toLocaleString('en-RW')} ${currency}`
}

onMounted(async () => {
  try {
    const res      = await api.get('/api/v1/launchpads?limit=20')
    listings.value = res.data || []
  } catch {
    listings.value = []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.launchpad-list        { display: flex; flex-direction: column; gap: var(--space-4); }
.launchpad-card__meta  { display: flex; gap: var(--space-3); flex-wrap: wrap; margin-bottom: var(--space-3); align-items: center; }
.launchpad-card__footer { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; }
.launchpad-price       { font-family: var(--font-mono); font-size: var(--text-base); color: var(--ic-teal-700); }
</style>
