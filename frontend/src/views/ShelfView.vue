<template>
  <div class="shelf-view page-container">
    <!-- Nav bar -->
    <div class="shelf-header">
      <van-nav-bar title="我的书架" fixed placeholder />
    </div>

    <!-- Loading skeleton -->
    <SkeletonList v-if="store.loading && store.items.length === 0" :count="5" />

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

    <!-- Shelf list -->
    <van-pull-refresh v-else v-model="refreshing" @refresh="onRefresh">
      <div class="shelf-list">
        <van-swipe-cell
          v-for="item in store.items"
          :key="`${item.sourceId}_${item.bookId}`"
        >
        <div
          class="shelf-item"
          @click="goToBook(item)"
        >
          <van-image
            class="shelf-cover"
            :src="item.cover"
            fit="cover"
            radius="4"
            lazy-load
          >
            <template #error>
              <img src="/bookfm.png" class="cover-default" alt="默认封面" />
            </template>
          </van-image>

          <div class="shelf-info">
            <p class="shelf-title ellipsis">{{ item.title }}</p>
            <p class="shelf-author ellipsis">{{ item.author }}</p>
            <p class="shelf-latest ellipsis">{{ item.latestChapter }}</p>
            <div class="shelf-progress" v-if="getProgress(item)">
              <span class="progress-text">读至：{{ getProgress(item)?.chapterTitle }}</span>
            </div>
            <van-button
              type="primary"
             
              plain
              class="shelf-read-btn"
              @click.stop="continueReading(item)"
            >
              继续阅读
            </van-button>
          </div>
        </div>
          <template #right>
            <van-button
              square
              type="danger"
              text="删除"
              class="shelf-delete-btn"
              @click="onDelete(item)"
            />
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
  // Fetch progress for all shelf items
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

.shelf-list {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shelf-item {
  display: flex;
  gap: 12px;
  background-color: var(--color-bg-white);
  border-radius: 8px;
  padding: 12px;
  cursor: pointer;
  active-opacity: 0.7;
}

.shelf-cover {
  width: 70px;
  height: 93px;
  flex-shrink: 0;
  border-radius: 4px;
  overflow: hidden;
  background-color: var(--color-border);
}

.cover-default {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.shelf-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.shelf-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.shelf-author {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.shelf-latest {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.shelf-progress {
  margin-top: 2px;
}

.progress-text {
  font-size: 11px;
  color: var(--color-primary);
}

.shelf-read-btn {
  margin-top: auto;
  align-self: flex-start;
}

.shelf-delete-btn {
  height: 100%;
}
</style>
