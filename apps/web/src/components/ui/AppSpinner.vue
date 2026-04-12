<template>
  <div class="spinner" :style="{ width: size + 'px', height: size + 'px' }" role="status" aria-label="Loading"></div>
</template>

<script setup>
defineProps({ size: { type: Number, default: 32 } })
</script>

<style scoped>
.spinner {
  border-radius: 50%;
  border: 3px solid var(--color-border-2);
  border-top-color: var(--ic-teal-700);
  animation: spin 0.75s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
