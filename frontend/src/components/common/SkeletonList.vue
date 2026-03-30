<template>
  <div class="skeleton-list">
    <div v-for="i in count" :key="i" class="skeleton-item">
      <van-skeleton-image class="skeleton-cover" />
      <div class="skeleton-content">
        <van-skeleton :row="3" :row-width="['80%', '50%', '65%']" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    count?: number
  }>(),
  {
    count: 5,
  },
)
</script>

<style scoped>
.skeleton-list {
  background-color: var(--color-bg-white);
}

.skeleton-item {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border);
}

.skeleton-cover {
  width: 64px !important;
  height: 85px !important;
  flex-shrink: 0;
  border-radius: 4px;
}

.skeleton-content {
  flex: 1;
  display: flex;
  align-items: center;
}
</style>
