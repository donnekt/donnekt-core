<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <h2 style="margin-bottom: var(--space-6)">Liquidity</h2>

        <div class="card card--elevated liquidity-balance" v-if="balance">
          <span class="text-label">Current balance</span>
          <p class="balance-amount">{{ fmtPrice(balance.balance) }}</p>
          <div class="liquidity-stats">
            <div>
              <span class="text-label">Total inflow</span>
              <p class="text-muted">{{ fmtPrice(balance.totalInflow) }}</p>
            </div>
            <div>
              <span class="text-label">Total outflow</span>
              <p class="text-muted">{{ fmtPrice(balance.totalOutflow) }}</p>
            </div>
          </div>
        </div>

        <h4 style="margin: var(--space-6) 0 var(--space-4)">Transaction history</h4>
        <div v-if="!ledger.length">
          <p class="text-muted">No transactions yet.</p>
        </div>
        <div class="ledger-list" v-else>
          <div v-for="entry in ledger" :key="entry.entryId" class="ledger-row">
            <span :class="['ledger-dir', `ledger-dir--${entry.direction}`]">
              {{ entry.direction === 'inflow' ? '↑' : '↓' }}
            </span>
            <div class="ledger-detail">
              <span class="text-label">{{ entry.txType }}</span>
              <p class="text-muted" v-if="entry.description">{{ entry.description }}</p>
            </div>
            <span class="ledger-amount">{{ fmtPrice(entry.amount) }}</span>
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

const balance = ref(null)
const ledger  = ref([])

function fmtPrice(amount, currency = 'RWF') {
  return `${Number(amount || 0).toLocaleString('en-RW')} ${currency}`
}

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
.liquidity-balance  { margin-bottom: var(--space-6); }
.balance-amount     { font-family: var(--font-mono); font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--ic-teal-700); margin: var(--space-2) 0; }
.liquidity-stats    { display: flex; gap: var(--space-8); margin-top: var(--space-4); }
.ledger-list        { display: flex; flex-direction: column; }
.ledger-row         { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) 0; border-bottom: 1px solid var(--color-border); }
.ledger-dir         { font-family: var(--font-mono); font-size: var(--text-lg); font-weight: var(--weight-bold); width: 24px; text-align: center; }
.ledger-dir--inflow  { color: var(--ic-success); }
.ledger-dir--outflow { color: var(--ic-coral); }
.ledger-detail      { flex: 1; }
.ledger-amount      { font-family: var(--font-mono); font-size: var(--text-sm); font-weight: var(--weight-medium); }
</style>
