<template>
  <div class="app-shell">
    <header class="home-nav" style="position: sticky; top:0; z-index: var(--z-nav); background: var(--color-bg); border-bottom: 1px solid var(--color-border); display:flex; align-items:center; justify-content:space-between; padding: var(--space-4) var(--space-8);">
      <AppLogo />
      <RouterLink to="/" class="btn btn--ghost btn--sm">← Home</RouterLink>
    </header>

    <main style="max-width: 760px; margin: 0 auto; padding: var(--space-12) var(--space-6);">
      <h1>About InConnect</h1>
      <p class="text-muted" style="font-size: var(--text-md); margin-bottom: var(--space-8)">
        A career-first ICT ecosystem for youth in Kigali, Rwanda and East Africa.
        Anti-addictive by design.
      </p>

      <section style="margin-bottom: var(--space-10)">
        <h2>What we believe</h2>
        <p>InConnect does not chase engagement metrics. It has no endless scroll. It does not sell your attention to advertisers. The platform is built on a simple premise: <em>show what you can do, not who you are.</em></p>
        <p style="margin-top: var(--space-4)">Four slogans guide us. We rotate them, and in time we'll settle on one or two. For now, all four are true:</p>
        <div class="about-slogans">
          <div class="about-slogan card">"Build. Connect. Get recognized."</div>
          <div class="about-slogan card">"You don't need noise. You need the right room."</div>
          <div class="about-slogan card">"Here we still use our brains, even as AI arrives."</div>
          <div class="about-slogan card">"We don't ask much about you. Just what you can do."</div>
        </div>
      </section>

      <section style="margin-bottom: var(--space-10)" v-if="pursuits.length">
        <h2>The five tracks</h2>
        <div class="about-pursuits">
          <div v-for="p in pursuits" :key="p.slug" class="card about-pursuit-card">
            <div class="about-pursuit-card__header">
              <span class="badge badge--teal">{{ p.name }}</span>
            </div>
            <p class="text-muted">{{ p.description }}</p>
          </div>
        </div>
      </section>

      <section style="margin-bottom: var(--space-10)" v-if="marks.length">
        <h2>What Nektizens say</h2>
        <div class="marks-grid">
          <div v-for="m in marks" :key="m.markId" class="mark-card card">
            <p style="font-style: italic; color: var(--color-text-2); margin-bottom: var(--space-4)">"{{ m.quote }}"</p>
            <strong style="font-size: var(--text-sm)">{{ m.authorName }}</strong>
            <span class="text-label" style="display:block">{{ m.authorRole }}</span>
          </div>
        </div>
      </section>

      <section>
        <h2>The company</h2>
        <p>InConnect is operated by <strong>Onnect LLC</strong>, registered with the Rwanda Development Board. Our infrastructure runs on Hostinger (Lithuania, EU) under Standard Contractual Clauses. Our emails are delivered via Resend. Our payments go through InTouch Communications, a licensed Rwandan payment gateway.</p>
        <p style="margin-top: var(--space-4)">This platform was designed and built in deep collaboration with Claude by Anthropic — not as a gimmick, but as honest acknowledgment of how it was made.</p>
      </section>
    </main>
    <AppFooter />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLogo   from '@/components/ui/AppLogo.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { api }   from '@/utils/api.js'

const pursuits = ref([])
const marks    = ref([])

onMounted(async () => {
  const [p, m] = await Promise.allSettled([
    api.get('/api/v1/site/pursuits'),
    api.get('/api/v1/site/marks'),
  ])
  if (p.status === 'fulfilled') pursuits.value = p.value.data || []
  if (m.status === 'fulfilled') marks.value    = m.value.data || []
})
</script>

<style scoped>
.about-slogans      { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); margin-top: var(--space-5); }
.about-slogan       { font-family: var(--font-display); font-size: var(--text-lg); color: var(--ic-teal-700); padding: var(--space-5); line-height: 1.4; }
.about-pursuits     { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); margin-top: var(--space-5); }
.about-pursuit-card__header { margin-bottom: var(--space-3); }
.marks-grid         { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--space-4); margin-top: var(--space-5); }
@media (max-width: 600px) { .about-slogans, .about-pursuits { grid-template-columns: 1fr; } }
</style>
