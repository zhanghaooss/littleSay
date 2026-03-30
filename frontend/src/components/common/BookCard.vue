<template>
  <div class="book-card">
    <van-image
      class="book-card__cover"
      :src="item.cover"
      fit="cover"
      radius="4"
      lazy-load
    >
      <template #error>
        <div class="cover-error">
          <van-icon name="photo-fail" size="20" />
        </div>
      </template>
    </van-image>

    <div class="book-card__info">
      <p class="book-card__title ellipsis-2">{{ item.title }}</p>
      <p class="book-card__author ellipsis">{{ item.author }}</p>
      <div class="book-card__tags">
        <van-tag plain type="primary" class="book-card__source">
          {{ item.sourceName }}
        </van-tag>
        <van-tag
          v-if="item.category"
          plain
         
        >
          {{ item.category }}
        </van-tag>
        <van-tag
          plain
          :type="item.status === 'completed' ? 'success' : 'warning'"
         
        >
          {{ statusLabel }}
        </van-tag>
      </div>
      <p class="book-card__latest ellipsis">{{ item.latestChapter }}</p>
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
</script>

<style scoped>
.book-card {
  display: flex;
  gap: 12px;
  padding: 12px 16px;
  background-color: var(--color-bg-white);
  border-bottom: 1px solid var(--color-border);
  cursor: pointer;
  transition: background-color 0.15s;
}

.book-card:active {
  background-color: #f5f5f5;
}

.book-card__cover {
  width: 64px;
  height: 85px;
  flex-shrink: 0;
  border-radius: 4px;
  overflow: hidden;
  background-color: var(--color-border);
}

.cover-error {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-disabled);
}

.book-card__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.book-card__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-text-primary);
}

.book-card__author {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.book-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 2px;
}

.book-card__latest {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: auto;
}
</style>
