<template>
  <div class="home-page">
    <AnnouncementBanner v-if="announcement" :announcement="announcement" />

    <header class="home-nav">
      <AppLogo />
      <div class="home-nav__actions">
        <RouterLink to="/launchpads" class="btn btn--ghost btn--sm">Launchpads</RouterLink>
        <RouterLink to="/login"      class="btn btn--ghost btn--sm">Sign in</RouterLink>
        <RouterLink to="/register"   class="btn btn--primary btn--sm">Get started</RouterLink>
      </div>
    </header>

    <main class="home-hero">
      <div class="home-hero__inner">
        <div class="home-hero__slogans">
          <p class="home-slogan home-slogan--small">{{ t('home.tagline') }}</p>
        </div>
        <h1 class="home-hero__headline">Build. Connect.<br>Get recognized.</h1>
        <p class="home-hero__sub">
          InConnect is a career-first ICT ecosystem for youth in Kigali and East Africa.
          Anti-addictive by design. Rewards real work, not scrolling.
        </p>
        <div class="home-hero__cta">
          <RouterLink to="/register" class="btn btn--primary btn--lg">Join InConnect — it's free</RouterLink>
          <RouterLink to="/launchpads" class="btn btn--outline btn--lg">Browse Launchpads</RouterLink>
        </div>

        <div class="home-pursuits" v-if="pursuits.length">
          <span v-for="p in pursuits" :key="p.slug" class="badge badge--teal">{{ p.name }}</span>
        </div>
      </div>
    </main>

    <section class="home-marks" v-if="marks.length">
      <div class="home-section-inner">
        <h2 class="home-section__title">What Nektizens say</h2>
        <div class="marks-grid">
          <div v-for="m in marks" :key="m.markId" class="mark-card card">
            <p class="mark-card__quote">"{{ m.quote }}"</p>
            <div class="mark-card__author">
              <span class="mark-card__name">{{ m.authorName }}</span>
              <span class="text-label">{{ m.authorRole }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="home-carousel" v-if="carousel.length">
      <div class="home-section-inner">
        <div class="carousel-track">
          <div v-for="item in carousel" :key="item.itemId" class="carousel-slide card card--elevated">
            <h3>{{ item.title }}</h3>
            <p class="text-muted">{{ item.subtitle }}</p>
            <a v-if="item.ctaUrl" :href="item.ctaUrl" class="btn btn--primary btn--sm" style="margin-top: var(--space-4)">
              {{ item.ctaText }}
            </a>
          </div>
        </div>
      </div>
    </section>

    <footer class="home-footer">
      <div class="home-footer__links">
        <RouterLink to="/about">About</RouterLink>
        <RouterLink to="/launchpads">Launchpads</RouterLink>
        <RouterLink to="/privacy">Privacy</RouterLink>
        <RouterLink to="/terms">Terms</RouterLink>
        <RouterLink to="/cookies">Cookies</RouterLink>
        <RouterLink to="/ai-policy">AI Policy</RouterLink>
      </div>
      <p class="home-footer__copy">&copy; {{ year }} Onnect LLC &middot; inconnect.com</p>
      <p class="home-footer__built">
        Built by Onnect LLC. Powered by Anthropic. Our developers engineered this platform in strategic partnership with Claude to ensure peak performance and reliability.
      </p>
    </footer>

    <AppToast />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import AppLogo             from '@/components/ui/AppLogo.vue'
import AppToast            from '@/components/ui/AppToast.vue'
import AnnouncementBanner  from '@/components/ui/AnnouncementBanner.vue'
import { api }             from '@/utils/api.js'
import { t }               from '@/utils/i18n.js'

const announcement = ref(null)
const pursuits     = ref([])
const marks        = ref([])
const carousel     = ref([])
const year         = new Date().getFullYear()

onMounted(async () => {
  const [ann, pur, mrk, car] = await Promise.allSettled([
    api.get('/api/v1/site/announcements'),
    api.get('/api/v1/site/pursuits'),
    api.get('/api/v1/site/marks'),
    api.get('/api/v1/site/carousel'),
  ])
  if (ann.status === 'fulfilled') announcement.value = ann.value.data
  if (pur.status === 'fulfilled') pursuits.value     = pur.value.data || []
  if (mrk.status === 'fulfilled') marks.value        = mrk.value.data || []
  if (car.status === 'fulfilled') carousel.value     = car.value.data || []
})
</script>

<style scoped>
.home-page          { min-height: 100dvh; display: flex; flex-direction: column; }
.home-nav           { display: flex; align-items: center; justify-content: space-between; padding: var(--space-4) var(--space-8); border-bottom: 1px solid var(--color-border); position: sticky; top: 0; background: var(--color-bg); z-index: var(--z-nav); }
.home-nav__actions  { display: flex; gap: var(--space-3); align-items: center; }
.home-hero          { flex: 1; display: flex; align-items: center; justify-content: center; padding: var(--space-16) var(--space-6); }
.home-hero__inner   { max-width: var(--content-max); text-align: center; }
.home-hero__headline{ font-size: clamp(32px, 5vw, 56px); margin-bottom: var(--space-5); line-height: 1.1; }
.home-hero__sub     { font-size: var(--text-md); color: var(--color-text-muted); max-width: 520px; margin: 0 auto var(--space-8); line-height: 1.7; }
.home-hero__cta     { display: flex; gap: var(--space-4); justify-content: center; flex-wrap: wrap; margin-bottom: var(--space-8); }
.home-pursuits      { display: flex; gap: var(--space-2); justify-content: center; flex-wrap: wrap; }
.home-slogan        { font-family: var(--font-display); color: var(--ic-teal-700); margin-bottom: var(--space-3); font-size: var(--text-lg); }
.home-section-inner { max-width: 860px; margin: 0 auto; padding: var(--space-12) var(--space-6); }
.home-section__title{ text-align: center; margin-bottom: var(--space-8); }
.marks-grid         { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: var(--space-4); }
.mark-card__quote   { font-style: italic; color: var(--color-text-2); margin-bottom: var(--space-4); line-height: 1.6; }
.mark-card__author  { display: flex; flex-direction: column; gap: var(--space-1); }
.mark-card__name    { font-weight: var(--weight-medium); font-size: var(--text-sm); }
.carousel-track     { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--space-4); }
.home-footer        { padding: var(--space-10) var(--space-6); text-align: center; border-top: 1px solid var(--color-border); }
.home-footer__links { display: flex; gap: var(--space-5); flex-wrap: wrap; justify-content: center; margin-bottom: var(--space-4); }
.home-footer__links a { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text-faint); }
.home-footer__links a:hover { color: var(--color-brand); }
.home-footer__copy  { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--color-text-faint); margin-bottom: var(--space-2); }
.home-footer__built { font-size: 11px; color: var(--color-text-faint); max-width: 480px; margin: 0 auto; line-height: 1.5; }
</style>
