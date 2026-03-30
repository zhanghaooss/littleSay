<template>
  <div class="error-state">
    <van-icon name="warning-o" class="error-icon" />
    <p class="error-message">{{ message }}</p>
    <van-button
      v-if="onRetry"
      type="primary"
      plain
      size="small"
      class="error-retry"
      @click="onRetry"
    >
      重试
    </van-button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  message: string
  onRetry?: () => void
}>()
</script>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  gap: 12px;
}

.error-icon {
  font-size: 48px;
  color: var(--color-text-disabled);
}

.error-message {
  font-size: 14px;
  color: var(--color-text-secondary);
  text-align: center;
  max-width: 240px;
  line-height: 1.5;
}

.error-retry {
  min-width: 88px;
  min-height: 44px;
}
</style>
