<template>
  <div class="app-shell">
    <AppNav />
    <div class="page-body">
      <main class="main-content">
        <div v-if="feed.loading && !feed.builds.length" class="feed-loading">
          <AppSpinner />
        </div>
        <div v-else-if="!feed.builds.length" class="feed-empty">
          <p>{{ t('feed.empty') }}</p>
        </div>
        <div v-else class="feed-list">
          <div v-for="build in feed.builds" :key="build.buildId" class="card card--hover feed-card">
            <div class="feed-card__meta">
              <span class="text-label">{{ build.pursuitSlug }}</span>
              <span class="text-label">{{ build.username }}</span>
            </div>
            <RouterLink :to="`/builds/${build.buildId}`">
              <h4>{{ build.title }}</h4>
            </RouterLink>
            <p class="text-muted" v-if="build.description">{{ build.description }}</p>
            <div class="feed-card__footer">
              <span class="text-label">{{ build.reactionCount }} {{ t('feed.reactions') }}</span>
              <span class="text-label">{{ build.realmName }}</span>
            </div>
          </div>
        </div>
        <button v-if="feed.pagination.hasMore" class="btn btn--outline" @click="feed.loadMore()" :disabled="feed.loading">
          {{ t('feed.loadMore') }}
        </button>
      </main>
    </div>
    <AppFooter />
    <AppToast />
  </div>
</template>

<script setup>
import { onMounted }    from 'vue'
import { useFeedStore } from '@/stores/feed.js'
import AppNav     from '@/components/layout/AppNav.vue'
import AppFooter  from '@/components/layout/AppFooter.vue'
import AppToast   from '@/components/ui/AppToast.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import { t }      from '@/utils/i18n.js'

const feed = useFeedStore()
onMounted(() => feed.fetchBuilds())
</script>

<style scoped>
.feed-loading, .feed-empty { display: flex; justify-content: center; padding: var(--space-12); }
.feed-list    { display: flex; flex-direction: column; gap: var(--space-4); margin-bottom: var(--space-6); }
.feed-card__meta   { display: flex; gap: var(--space-4); margin-bottom: var(--space-2); color: var(--color-text-faint); }
.feed-card__footer { display: flex; gap: var(--space-4); margin-top: var(--space-3); color: var(--color-text-faint); }
</style>
