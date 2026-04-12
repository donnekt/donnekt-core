<template>
  <div class="flash" role="alert" aria-live="polite">
    <div
      v-for="f in ui.flashes"
      :key="f.id"
      :class="['flash__item', `flash__item--${f.type}`]"
    >
      <span>{{ f.message }}</span>
    </div>
  </div>
</template>

<script setup>
import { useUiStore } from '@/stores/ui.js'
const ui = useUiStore()
</script>
