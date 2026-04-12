<template>
  <button
    :class="['btn', `btn--${variant}`, size && `btn--${size}`, full && 'btn--full', pill && 'btn--pill']"
    :disabled="disabled || loading"
    v-bind="$attrs"
  >
    <span v-if="loading" class="btn-spinner" aria-hidden="true"></span>
    <slot />
  </button>
</template>

<script setup>
defineProps({
  variant:  { type: String, default: 'primary' },
  size:     { type: String, default: null },
  full:     { type: Boolean, default: false },
  pill:     { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  loading:  { type: Boolean, default: false },
})
</script>

<style scoped>
.btn-spinner {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,0.35);
  border-top-color: #fff;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
