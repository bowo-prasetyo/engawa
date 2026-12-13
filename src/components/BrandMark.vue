<script setup>
// Engawa's mark: the eave, the lit shoji of the inner room, the veranda's
// post and floor (docs/BRAND.md). The same drawing as scripts/build-brand.py,
// which makes the icons.
defineProps({
  size: { type: Number, default: 32 },
})
</script>

<template>
  <svg class="brand-mark" :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M4 14H60L55 20H9Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
    <rect v-for="x in [10, 18, 26]" :key="x" class="light" :x="x" y="23" width="6" height="20" rx="0.75" />
    <rect x="46" y="20" width="4" height="26" fill="currentColor" />
    <rect x="6" y="46" width="52" height="6" rx="2" fill="currentColor" />
  </svg>
</template>

<style scoped>
.brand-mark {
  flex: none;
  color: var(--text);
}
.light {
  fill: var(--lantern);
}
</style>
