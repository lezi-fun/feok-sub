<template>
  <span class="y-logo" role="img" aria-label="乐子Domain">
    <img class="y-logo__mark" src="/brand/lezidomain-mark.png" alt="" width="64" height="64" />
    <span v-if="variant === 'lockup'">乐子Domain</span>
  </span>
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
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: rgb(var(--y-text));
  font-size: 0.875rem;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}

.y-logo__mark {
  flex: none;
  width: auto;
  height: 100%;
  border-radius: 25%;
}
</style>
