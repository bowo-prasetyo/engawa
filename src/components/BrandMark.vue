<script setup>
// Engawa's mark: the eave, the lantern and the veranda floor (docs/BRAND.md).
// The same drawing as scripts/build-brand.py, which makes the icons.
defineProps({
  size: { type: Number, default: 32 },
})
</script>

<template>
  <svg class="brand-mark" :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path d="M4 13Q32 17.5 60 13L55 20H9Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
    <circle class="light" cx="32" cy="33" r="8" />
    <rect x="10" y="46" width="44" height="6" rx="2" fill="currentColor" />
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
