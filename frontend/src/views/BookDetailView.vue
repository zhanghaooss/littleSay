<template>
  <div class="book-detail-view page-container">
    <!-- Nav bar -->
    <van-nav-bar
      title="书籍详情"
      left-arrow
      fixed
      placeholder
      @click-left="router.back()"
    />

    <!-- Loading skeleton -->
    <div v-if="loading" class="detail-skeleton">
      <van-skeleton :row="8" />
    </div>

    <!-- Error state -->
    <ErrorState v-else-if="error" :message="error" :on-retry="loadData" />

    <template v-else-if="book">
      <!-- Hero banner -->
      <div class="book-hero">
        <div class="hero-bg" :style="{ backgroundImage: `url(${book.cover || '/bookfm.png'})` }" />
        <div class="hero-gradient" />
        <div class="hero-content">
          <van-image
            class="book-cover"
            :src="book.cover"
            fit="cover"
            radius="6"
            lazy-load
          >
            <template #error>
              <img src="/bookfm.png" class="cover-default" alt="默认封面" />
            </template>
          </van-image>
          <div class="book-meta">
            <h1 class="book-title ellipsis-2">{{ book.title }}</h1>
            <p class="book-author">{{ book.author }}</p>
            <div class="book-tags">
              <van-tag plain type="primary">{{ book.sourceName }}</van-tag>
              <van-tag
                plain
                :type="book.status === 'completed' ? 'success' : 'warning'"

              >
                {{ statusLabel }}
              </van-tag>
              <van-tag v-if="book.category" plain>{{ book.category }}</van-tag>
            </div>
            <p class="book-stats">{{ book.chapterCount }} 章 · {{ book.latestChapter }}</p>
          </div>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="book-actions">
        <van-button
          :type="isInShelf ? 'default' : 'primary'"
          size="small"
          :loading="shelfLoading"
          @click="toggleShelf"
        >
          {{ isInShelf ? '已在书架' : '加入书架' }}
        </van-button>
      </div>

      <!-- Description -->
      <div class="book-section">
        <div class="section-title">简介</div>
        <div class="book-description" :class="{ collapsed: !descExpanded }">
          {{ book.description }}
        </div>
        <div class="expand-btn" @click="descExpanded = !descExpanded">
          {{ descExpanded ? '收起' : '展开' }}
        </div>
      </div>

      <!-- Chapter list -->
      <div class="book-section">
        <div class="section-header">
          <span class="section-title">目录</span>
          <van-icon
            :name="tocOrder === 'asc' ? 'ascending' : 'descending'"
            @click="toggleOrder"
          />
        </div>

        <div v-if="tocLoading" class="toc-loading">
          <van-loading size="24" />
        </div>

        <van-cell-group v-else inset>
          <van-cell
            v-for="chapter in tocChapters"
            :key="chapter.id"
            :title="chapter.title"
            is-link
            :class="{ 'toc-vip': chapter.isVip }"
            @click="goToChapter(chapter.id)"
          />
        </van-cell-group>
      </div>
    </template>

    <!-- Bottom read button -->
    <div v-if="book" class="bottom-bar">
      <van-button type="primary" block round @click="startReading">
        {{ continueChapterId ? '继续阅读' : '立即阅读' }}
      </van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import type { BookDetail } from '@shared/book'
import type { ChapterItem } from '@shared/chapter'
import { getBookDetail, getTableOfContents } from '@/api/book'
import { useShelfStore } from '@/stores/shelf'
import { useProgressStore } from '@/stores/progress'
import ErrorState from '@/components/common/ErrorState.vue'
import { showToast } from 'vant'

const router = useRouter()
const route = useRoute()
const shelfStore = useShelfStore()
const progressStore = useProgressStore()

const sourceId = route.params.sourceId as string
const bookId = route.params.bookId as string

const book = ref<BookDetail | null>(null)
const tocChapters = ref<ChapterItem[]>([])
const loading = ref(true)
const tocLoading = ref(false)
const error = ref<string | null>(null)
const descExpanded = ref(false)
const tocOrder = ref<'asc' | 'desc'>('asc')
const shelfLoading = ref(false)
const continueChapterId = ref<string | null>(null)

const isInShelf = computed(() => shelfStore.isInShelf(sourceId, bookId))
const statusLabel = computed(() => {
  if (!book.value) return ''
  const map: Record<string, string> = { ongoing: '连载中', completed: '已完结', unknown: '未知' }
  return map[book.value.status] ?? '未知'
})

async function loadData() {
  loading.value = true
  error.value = null
  try {
    book.value = await getBookDetail(sourceId, bookId)
    await loadToc()
  } catch (err) {
    error.value = err instanceof Error ? err.message : '加载失败'
  } finally {
    loading.value = false
  }
}

async function loadToc() {
  tocLoading.value = true
  try {
    const data = await getTableOfContents(sourceId, bookId, tocOrder.value)
    tocChapters.value = data
  } finally {
    tocLoading.value = false
  }
}

async function toggleOrder() {
  tocOrder.value = tocOrder.value === 'asc' ? 'desc' : 'asc'
  await loadToc()
}

async function toggleShelf() {
  if (!book.value) return
  shelfLoading.value = true
  try {
    if (isInShelf.value) {
      await shelfStore.removeBook(sourceId, bookId)
      showToast('已从书架移除')
    } else {
      await shelfStore.addBook({
        sourceId,
        bookId,
        title: book.value.title,
        author: book.value.author,
        cover: book.value.cover,
      })
      showToast('已加入书架')
    }
  } catch {
    showToast('操作失败，请重试')
  } finally {
    shelfLoading.value = false
  }
}

function goToChapter(chapterId: string) {
  router.push(`/chapter/${sourceId}/${bookId}/${chapterId}`)
}

function startReading() {
  const target = continueChapterId.value ?? tocChapters.value[0]?.id
  if (target) {
    router.push(`/chapter/${sourceId}/${bookId}/${target}`)
  }
}

onMounted(async () => {
  await shelfStore.fetchShelf()
  const progress = await progressStore.fetchProgress(sourceId, bookId)
  if (progress) {
    continueChapterId.value = progress.chapterId
  }
  await loadData()
})
</script>

<style scoped>
.book-detail-view {
  background-color: var(--color-bg);
  padding-bottom: calc(80px + var(--safe-area-bottom));
}

.detail-skeleton {
  padding: 16px;
}

.book-hero {
  position: relative;
  overflow: hidden;
  padding: 24px 16px 28px;
}

.hero-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(24px) brightness(0.35);
  transform: scale(1.15);
}

.hero-gradient {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.5) 100%);
}

.hero-content {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 16px;
  align-items: flex-end;
}

.book-cover {
  width: 100px;
  height: 133px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
  background-color: var(--color-border);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
}

.cover-default {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.book-title {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: #ffffff;
}

.book-author {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.book-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.book-stats {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 2px;
}

.book-actions {
  padding: 12px 16px;
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border);
  display: flex;
  gap: 8px;
}

.book-section {
  margin-top: 8px;
  background-color: var(--color-bg-white);
  padding: 16px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--color-text-primary);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.book-description {
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text-secondary);
  white-space: pre-wrap;
}

.book-description.collapsed {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.expand-btn {
  margin-top: 6px;
  font-size: 13px;
  color: var(--color-primary);
  cursor: pointer;
}

.toc-loading {
  display: flex;
  justify-content: center;
  padding: 24px;
}

.toc-vip :deep(.van-cell__title) {
  color: var(--color-warning);
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px 16px;
  padding-bottom: calc(12px + var(--safe-area-bottom));
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border);
  z-index: 100;
}
</style>
