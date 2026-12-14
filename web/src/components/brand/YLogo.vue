<template>
  <svg
    v-if="variant === 'mark'"
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="LeziDomain"
    class="y-logo"
  >
    <defs>
      <clipPath id="lezidomain-mark-clip"><rect width="64" height="64" rx="18" /></clipPath>
    </defs>
    <image href="/brand/lezidomain-mark.png" width="64" height="64" clip-path="url(#lezidomain-mark-clip)" />
  </svg>
  <svg
    v-else
    viewBox="0 0 300 80"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="LeziDomain"
    class="y-logo"
  >
    <defs>
      <clipPath id="lezidomain-lockup-clip"><rect x="4" y="4" width="72" height="72" rx="20" /></clipPath>
    </defs>
    <image href="/brand/lezidomain-mark.png" x="4" y="4" width="72" height="72" clip-path="url(#lezidomain-lockup-clip)" />
    <text x="92" y="54" font-size="40" font-weight="800" letter-spacing="-1" fill="currentColor" font-family="inherit">乐子Domain</text>
  </svg>
</template>

<script setup>
defineProps({
  variant: {
    type: String,
    default: 'lockup',
    validator: (v) => ['lockup', 'mark'].includes(v),
  },
})
</script>

<style scoped>
.y-logo {
  display: block;
  color: rgb(var(--y-text));
}
</style>
