<template>
  <div class="flex flex-col items-center justify-center gap-3" :class="compact ? 'py-8' : 'py-12'" role="status" :aria-label="label || 'Loading'">
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" :style="{ width: size + 'px', height: size + 'px' }" class="l-loader">
      <defs>
        <linearGradient :id="gradientId" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stop-color="#2E9BFF" />
          <stop offset="1" stop-color="#2EE6A8" />
        </linearGradient>
      </defs>
      <path
        class="l-track"
        d="M24 10V46a6 6 0 0 0 6 6h20"
        stroke-width="10"
        stroke-linecap="round"
        stroke-linejoin="round"
        fill="none"
      />
      <path
        class="l-draw"
        d="M24 10V46a6 6 0 0 0 6 6h20"
        :stroke="`url(#${gradientId})`"
        stroke-width="10"
        stroke-linecap="round"
        stroke-linejoin="round"
        fill="none"
        pathLength="100"
      />
    </svg>
    <span v-if="label" class="font-mono text-xs uppercase tracking-[0.08em] text-y-faint">{{ label }}</span>
  </div>
</template>

<script setup>
defineProps({
  size: { type: Number, default: 64 },
  label: { type: String, default: '' },
  compact: { type: Boolean, default: false },
})

const gradientId = `l-loader-${Math.random().toString(36).slice(2, 8)}`
</script>

<style scoped>
.l-track {
  stroke: rgb(127 179 255 / 0.35);
}
.l-draw {
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  animation: l-draw 1.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
  filter: drop-shadow(0 0 8px rgb(46 155 255 / 0.85)) drop-shadow(0 0 18px rgb(46 230 168 / 0.45));
}
@keyframes l-draw {
  0% { stroke-dashoffset: 100; opacity: 1; }
  55% { stroke-dashoffset: 0; opacity: 1; }
  82% { stroke-dashoffset: 0; opacity: 1; }
  92% { stroke-dashoffset: 0; opacity: 0.25; }
  100% { stroke-dashoffset: 100; opacity: 0.25; }
}
@media (prefers-reduced-motion: reduce) {
  .l-draw { animation: none; stroke-dashoffset: 0; }
}
</style>
