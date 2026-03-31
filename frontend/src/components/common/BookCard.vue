<template>
  <div class="book-card">
    <van-image
      class="book-card__cover"
      :src="item.cover"
      fit="cover"
      radius="6"
      lazy-load
    >
      <template #error>
        <img src="/bookfm.png" class="cover-default" alt="默认封面" />
      </template>
    </van-image>

    <div class="book-card__info">
      <p class="book-card__title ellipsis-2">{{ item.title }}</p>
      <p class="book-card__author ellipsis">{{ item.author }}</p>
      <p class="book-card__latest ellipsis">{{ item.latestChapter }}</p>
      <div class="book-card__footer">
        <van-tag plain type="primary" class="book-card__source">{{ item.sourceName }}</van-tag>
        <span class="book-card__status" :class="statusClass">{{ statusLabel }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { SearchBookItem } from '@shared/search'

const props = defineProps<{
  item: SearchBookItem
}>()

const statusLabel = computed(() => {
  const map: Record<string, string> = {
    ongoing: '连载中',
    completed: '已完结',
    unknown: '未知',
  }
  return map[props.item.status] ?? '未知'
})

const statusClass = computed(() => ({
  'status--ongoing': props.item.status === 'ongoing',
  'status--completed': props.item.status === 'completed',
}))
</script>

<style scoped>
.book-card {
  display: flex;
  gap: 14px;
  padding: 14px 16px;
  background-color: var(--color-bg-white);
  border-bottom: 1px solid var(--color-border);
  cursor: pointer;
  transition: background-color 0.15s;
}

.book-card:active {
  background-color: #f0f2ff;
}

.book-card__cover {
  width: 80px;
  height: 106px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
  background-color: var(--color-border);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.cover-default {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-card__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.book-card__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-text-primary);
}

.book-card__author {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.book-card__latest {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: auto;
}

.book-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 2px;
}

.book-card__source {
  font-size: 11px;
}

.book-card__status {
  font-size: 11px;
  font-weight: 500;
}

.status--ongoing {
  color: var(--color-warning);
}

.status--completed {
  color: var(--color-success);
}
</style>
