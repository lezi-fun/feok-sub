<template>
  <svg
    v-if="variant === 'mark'"
    viewBox="0 0 64 64"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="LeziDomain"
    class="y-logo"
  >
    <path
      d="M32 54V35M32 35C32 26.5 24.5 22 16.5 14.5M32 35C32 26.5 39.5 22 47.5 14.5"
      stroke="currentColor"
      stroke-width="6.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      fill="none"
    />
    <circle cx="15" cy="13" r="7" class="y-logo-node" />
    <circle cx="49" cy="13" r="7" class="y-logo-node" />
  </svg>
  <svg
    v-else
    viewBox="0 0 300 80"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="LeziDomain"
    class="y-logo"
  >
    <path
      d="M32 54V35M32 35C32 26.5 24.5 22 16.5 14.5M32 35C32 26.5 39.5 22 47.5 14.5"
      stroke="currentColor"
      stroke-width="6.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      fill="none"
    />
    <circle cx="15" cy="13" r="7" class="y-logo-node" />
    <circle cx="49" cy="13" r="7" class="y-logo-node" />
    <text x="76" y="52" font-size="40" font-weight="800" letter-spacing="-1" fill="currentColor" font-family="inherit">乐子Domain</text>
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
.y-logo-node {
  fill: rgb(var(--y-node));
}
</style>
