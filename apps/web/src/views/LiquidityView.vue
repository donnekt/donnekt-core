<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2>{{ t('liquidity.title') }}</h2>

        <div class="card card--elevated liquidity-balance" v-if="balance">
          <span class="text-label">{{ t('liquidity.balance') }}</span>
          <p class="text-stat">{{ formatPrice(balance.balance) }}</p>
          <div class="liquidity-stats">
            <div>
              <span class="text-label">{{ t('liquidity.inflow') }}</span>
              <p class="text-muted">{{ formatPrice(balance.totalInflow) }}</p>
            </div>
            <div>
              <span class="text-label">{{ t('liquidity.outflow') }}</span>
              <p class="text-muted">{{ formatPrice(balance.totalOutflow) }}</p>
            </div>
          </div>
        </div>

        <div class="ledger-list" v-if="ledger.length">
          <div v-for="entry in ledger" :key="entry.entryId" class="ledger-row">
            <span :class="['ledger-direction', `ledger-direction--${entry.direction}`]">
              {{ entry.direction === 'inflow' ? '+' : '-' }}
            </span>
            <div class="ledger-detail">
              <span class="text-label">{{ entry.txType }}</span>
              <p class="text-muted">{{ entry.description }}</p>
            </div>
            <span class="text-stat ledger-amount">{{ formatPrice(entry.amount) }}</span>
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
import AppNav    from '@/components/layout/AppNav.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AppToast  from '@/components/ui/AppToast.vue'
import { api }   from '@/utils/api.js'
import { t }     from '@/utils/i18n.js'
import { formatPrice } from '@inconnect/shared/utils'

const balance = ref(null)
const ledger  = ref([])

onMounted(async () => {
  try {
    const [b, l] = await Promise.all([
      api.get('/api/v1/liquidity'),
      api.get('/api/v1/liquidity/ledger?limit=30'),
    ])
    balance.value = b.data
    ledger.value  = l.data || []
  } catch {}
})
</script>

<style scoped>
.liquidity-balance { margin-bottom: var(--space-6); }
.text-stat         { font-size: var(--text-2xl); margin: var(--space-2) 0; }
.liquidity-stats   { display: flex; gap: var(--space-8); margin-top: var(--space-4); }
.ledger-list       { display: flex; flex-direction: column; gap: var(--space-2); }
.ledger-row        { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) 0; border-bottom: 1px solid var(--color-border); }
.ledger-direction  { font-family: var(--font-mono); font-size: var(--text-lg); font-weight: var(--weight-bold); width: 20px; }
.ledger-direction--inflow  { color: var(--ic-success); }
.ledger-direction--outflow { color: var(--ic-coral); }
.ledger-detail     { flex: 1; }
.ledger-amount     { font-size: var(--text-base); }
</style>
