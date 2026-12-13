<script setup>
// A softly breathing paper lantern in the session's hue.
defineProps({
  hue: { type: Number, required: true },
  size: { type: Number, default: 72 },
})
</script>

<template>
  <svg
    class="lantern"
    :width="size"
    :height="size * 1.3"
    viewBox="0 0 100 130"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <radialGradient :id="`glow-${hue}`" cx="50%" cy="55%" r="60%">
        <stop offset="0%" :stop-color="`hsl(${hue} 95% 78%)`" />
        <stop offset="60%" :stop-color="`hsl(${hue} 80% 58%)`" />
        <stop offset="100%" :stop-color="`hsl(${hue} 70% 40%)`" />
      </radialGradient>
    </defs>
    <circle class="halo" cx="50" cy="68" r="48" :fill="`hsl(${hue} 90% 60% / 0.16)`" />
    <rect x="40" y="10" width="20" height="8" rx="2" fill="currentColor" opacity="0.7" />
    <ellipse cx="50" cy="68" rx="34" ry="46" :fill="`url(#glow-${hue})`" />
    <path
      d="M50 22 C 30 40, 30 96, 50 114 M50 22 C 70 40, 70 96, 50 114"
      fill="none"
      stroke="currentColor"
      stroke-opacity="0.18"
    />
    <rect x="40" y="114" width="20" height="7" rx="2" fill="currentColor" opacity="0.7" />
  </svg>
</template>

<style scoped>
.lantern {
  color: var(--text);
  overflow: visible;
}
.halo {
  transform-origin: 50px 68px;
  animation: breathe 6s var(--ease) infinite;
}
</style>
