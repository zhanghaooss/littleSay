<template>
  <div class="shelf-view page-container">
    <!-- Nav bar -->
    <div class="shelf-header">
      <van-nav-bar title="我的书架" fixed placeholder />
    </div>

    <!-- Loading skeleton -->
    <SkeletonList v-if="store.loading && store.items.length === 0" :count="6" />

    <!-- Empty shelf -->
    <van-empty
      v-else-if="!store.loading && store.items.length === 0"
      image="https://fastly.jsdelivr.net/npm/@vant/assets/custom-empty-image.png"
      description="书架空空如也，快去搜索添加吧"
    >
      <template #bottom>
        <van-button type="primary" round @click="router.push('/')">去搜索</van-button>
      </template>
    </van-empty>

    <!-- Shelf grid -->
    <van-pull-refresh v-else v-model="refreshing" @refresh="onRefresh">
      <div class="shelf-grid">
        <van-swipe-cell
          v-for="item in store.items"
          :key="`${item.sourceId}_${item.bookId}`"
          class="shelf-swipe-cell"
        >
          <div class="shelf-card" @click="goToBook(item)">
            <div class="card-cover-wrap">
              <van-image
                class="card-cover"
                :src="item.cover"
                fit="cover"
                lazy-load
              >
                <template #error>
                  <img src="/bookfm.png" class="cover-default" alt="默认封面" />
                </template>
              </van-image>
              <div v-if="getProgress(item)" class="card-progress-bar">
                <div
                  class="card-progress-fill"
                  :style="{ width: `${getProgress(item)?.scrollPercent ?? 0}%` }"
                />
              </div>
            </div>
            <div class="card-info">
              <p class="card-title ellipsis-2">{{ item.title }}</p>
              <p class="card-author ellipsis">{{ item.author }}</p>
              <p v-if="getProgress(item)" class="card-progress-text ellipsis">
                读至：{{ getProgress(item)?.chapterTitle }}
              </p>
              <van-button
                type="primary"
                size="mini"
                plain
                class="card-read-btn"
                @click.stop="continueReading(item)"
              >
                继续阅读
              </van-button>
            </div>
          </div>
          <template #right>
            <div class="delete-action" @click="onDelete(item)">
              <van-icon name="delete-o" size="20" />
              <span>删除</span>
            </div>
          </template>
        </van-swipe-cell>
      </div>
    </van-pull-refresh>

    <BottomTabBar />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import type { ShelfItem } from '@shared/shelf'
import type { ReadingProgress } from '@shared/progress'
import { useShelfStore } from '@/stores/shelf'
import { useProgressStore } from '@/stores/progress'
import SkeletonList from '@/components/common/SkeletonList.vue'
import BottomTabBar from '@/components/common/BottomTabBar.vue'

const router = useRouter()
const store = useShelfStore()
const progressStore = useProgressStore()

const refreshing = ref(false)

function getProgress(item: ShelfItem): ReadingProgress | undefined {
  return progressStore.getProgress(item.sourceId, item.bookId)
}

async function onRefresh() {
  await store.fetchShelf()
  refreshing.value = false
}

function goToBook(item: ShelfItem) {
  router.push(`/book/${item.sourceId}/${item.bookId}`)
}

async function onDelete(item: ShelfItem) {
  try {
    await showConfirmDialog({
      title: '移出书架',
      message: `确认移除《${item.title}》？`,
    })
  } catch {
    return
  }
  try {
    await store.removeBook(item.sourceId, item.bookId)
    showToast('已移出书架')
  } catch {
    showToast('操作失败，请重试')
  }
}

function continueReading(item: ShelfItem) {
  const progress = getProgress(item)
  if (progress) {
    router.push(`/chapter/${item.sourceId}/${item.bookId}/${progress.chapterId}`)
  } else {
    router.push(`/book/${item.sourceId}/${item.bookId}`)
  }
}

onMounted(async () => {
  await store.fetchShelf()
  for (const item of store.items) {
    progressStore.fetchProgress(item.sourceId, item.bookId)
  }
})
</script>

<style scoped>
.shelf-view {
  background-color: var(--color-bg);
  padding-bottom: calc(50px + var(--safe-area-bottom));
}

.shelf-header {
  padding-top: var(--safe-area-top);
}

.shelf-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  padding: 12px;
}

.shelf-swipe-cell {
  border-radius: 10px;
  overflow: hidden;
}

.shelf-card {
  background-color: var(--color-bg-white);
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card-cover-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background-color: var(--color-border);
}

.card-cover {
  width: 100%;
  height: 100%;
}

.cover-default {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-progress-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  background-color: rgba(255, 255, 255, 0.3);
}

.card-progress-fill {
  height: 100%;
  background-color: var(--color-primary);
  transition: width 0.3s ease;
  min-width: 4px;
}

.card-info {
  padding: 8px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-text-primary);
}

.card-author {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.card-progress-text {
  font-size: 10px;
  color: var(--color-primary);
  margin-top: 1px;
}

.card-read-btn {
  margin-top: 6px;
  align-self: flex-start;
}

.delete-action {
  width: 64px;
  height: 100%;
  background-color: var(--color-danger);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 12px;
  cursor: pointer;
}
</style>
