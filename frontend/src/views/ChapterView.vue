<template>
  <div
    class="chapter-view"
    :class="`reader-theme-${readerStore.theme}`"
    :style="readerStyle"
    @click="handleContentClick"
  >
    <!-- Reading progress bar -->
    <div class="reading-progress-bar" :style="{ width: `${scrollProgress}%` }" />

    <!-- Top toolbar -->
    <ReaderToolbar
      :visible="toolbarVisible"
      :title="chapter?.title ?? ''"
      @prev="goToPrev"
      @next="goToNext"
      @open-toc="showToc = true"
      @open-settings="showSettings = true"
      @back="router.back()"
    />

    <!-- Main content -->
    <div v-if="loading" class="chapter-loading">
      <van-loading size="32" vertical>加载中...</van-loading>
    </div>

    <ErrorState
      v-else-if="error"
      :message="error"
      :on-retry="loadChapter"
    />

    <div v-else-if="chapter" ref="contentRef" class="chapter-content">
      <h2 class="chapter-title">{{ chapter.title }}</h2>
      <div class="chapter-body" v-html="formattedContent" />
      <!-- Navigation area at bottom -->
      <div class="chapter-nav-bottom">
        <van-button
          v-if="chapter.prevChapter"
          plain
          size="small"
          @click.stop="goToPrev"
        >
          上一章
        </van-button>
        <span v-else class="nav-disabled">已是第一章</span>

        <van-button
          v-if="chapter.nextChapter"
          plain
          type="primary"
          size="small"
          @click.stop="goToNext"
        >
          下一章
        </van-button>
        <span v-else class="nav-disabled">已是最后一章</span>
      </div>
    </div>

    <!-- Table of Contents popup -->
    <van-popup
      v-model:show="showToc"
      position="right"
      :style="{ width: '80%', height: '100%' }"
    >
      <div class="toc-popup">
        <div class="toc-header">
          <span>目录</span>
          <van-icon name="cross" @click="showToc = false" />
        </div>
        <div v-if="tocLoading" class="toc-loading-inner">
          <van-loading size="24" />
        </div>
        <van-cell-group v-else>
          <van-cell
            v-for="item in tocChapters"
            :key="item.id"
            :title="item.title"
            :class="{ 'toc-active': item.id === chapterId }"
            @click="jumpToChapter(item.id)"
          />
        </van-cell-group>
      </div>
    </van-popup>

    <!-- Reader settings popup -->
    <van-popup
      v-model:show="showSettings"
      position="bottom"
      round
    >
      <div class="settings-panel">
        <div class="settings-title">阅读设置</div>

        <div class="settings-row">
          <span class="settings-label">字体大小</span>
          <div class="settings-control">
            <van-button size="small" @click="readerStore.setFontSize(readerStore.fontSize - 1)">A-</van-button>
            <span class="settings-value">{{ readerStore.fontSize }}px</span>
            <van-button size="small" @click="readerStore.setFontSize(readerStore.fontSize + 1)">A+</van-button>
          </div>
        </div>

        <div class="settings-row">
          <span class="settings-label">行间距</span>
          <div class="settings-control">
            <van-button size="small" @click="readerStore.setLineHeight(+(readerStore.lineHeight - 0.2).toFixed(1))">-</van-button>
            <span class="settings-value">{{ readerStore.lineHeight }}</span>
            <van-button size="small" @click="readerStore.setLineHeight(+(readerStore.lineHeight + 0.2).toFixed(1))">+</van-button>
          </div>
        </div>

        <div class="settings-row">
          <span class="settings-label">主题</span>
          <div class="theme-options">
            <div
              v-for="t in themes"
              :key="t.value"
              class="theme-option"
              :class="{ active: readerStore.theme === t.value }"
              :style="{ backgroundColor: t.bg, color: t.color }"
              @click="readerStore.setTheme(t.value)"
            >
              {{ t.label }}
            </div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import type { ChapterContent } from '@shared/chapter'
import type { ChapterItem } from '@shared/chapter'
import type { ReaderTheme } from '@/stores/reader'
import { getChapterContent } from '@/api/chapter'
import { getTableOfContents } from '@/api/book'
import { useReaderStore } from '@/stores/reader'
import { useProgressStore } from '@/stores/progress'
import ReaderToolbar from '@/components/reader/ReaderToolbar.vue'
import ErrorState from '@/components/common/ErrorState.vue'

const router = useRouter()
const route = useRoute()
const readerStore = useReaderStore()
const progressStore = useProgressStore()

const sourceId = route.params.sourceId as string
const bookId = route.params.bookId as string
const chapterId = route.params.chapterId as string

const chapter = ref<ChapterContent | null>(null)
const tocChapters = ref<ChapterItem[]>([])
const loading = ref(true)
const tocLoading = ref(false)
const error = ref<string | null>(null)
const toolbarVisible = ref(false)
const showToc = ref(false)
const showSettings = ref(false)
const contentRef = ref<HTMLElement | null>(null)
const scrollProgress = ref(0)

function updateScrollProgress() {
  const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight
  scrollProgress.value = docHeight > 0 ? Math.round((window.scrollY / docHeight) * 100) : 0
}

const themes: { value: ReaderTheme; label: string; bg: string; color: string }[] = [
  { value: 'white', label: '白', bg: '#ffffff', color: '#333333' },
  { value: 'green', label: '护眼', bg: '#e9f0e1', color: '#3a3a3a' },
  { value: 'dark', label: '夜间', bg: '#1a1a1a', color: '#aaaaaa' },
]

const readerStyle = computed(() => ({
  fontSize: `${readerStore.fontSize}px`,
  lineHeight: readerStore.lineHeight,
  backgroundColor: 'var(--reader-bg)',
  color: 'var(--reader-color)',
}))

const formattedContent = computed(() => {
  if (!chapter.value) return ''
  return chapter.value.content
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p}</p>`)
    .join('')
})

async function loadChapter() {
  loading.value = true
  error.value = null
  try {
    chapter.value = await getChapterContent(sourceId, chapterId, bookId)
    // Scroll to top after loading
    window.scrollTo({ top: 0 })
  } catch (err) {
    error.value = err instanceof Error ? err.message : '章节加载失败'
  } finally {
    loading.value = false
  }
}

async function loadToc() {
  if (tocChapters.value.length > 0) return
  tocLoading.value = true
  try {
    const data = await getTableOfContents(sourceId, bookId)
    tocChapters.value = data
  } finally {
    tocLoading.value = false
  }
}

function handleContentClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  // Don't toggle toolbar if clicking buttons or links
  if (target.closest('button') || target.closest('a')) return
  const rect = document.documentElement.getBoundingClientRect()
  const clickX = e.clientX - rect.left
  const width = document.documentElement.clientWidth
  // Middle third toggles toolbar, sides flip chapter
  const section = clickX / width
  if (section < 0.25) {
    goToPrev()
  } else if (section > 0.75) {
    goToNext()
  } else {
    toolbarVisible.value = !toolbarVisible.value
  }
}

function goToPrev() {
  if (chapter.value?.prevChapter) {
    router.replace(`/chapter/${sourceId}/${bookId}/${chapter.value.prevChapter.id}`)
    loadChapter()
  }
}

function goToNext() {
  if (chapter.value?.nextChapter) {
    router.replace(`/chapter/${sourceId}/${bookId}/${chapter.value.nextChapter.id}`)
    loadChapter()
  }
}

function jumpToChapter(id: string) {
  showToc.value = false
  router.replace(`/chapter/${sourceId}/${bookId}/${id}`)
  loadChapter()
}

// Save reading progress on unmount
function saveProgress() {
  if (!chapter.value) return
  const scrollPercent =
    document.documentElement.scrollHeight > document.documentElement.clientHeight
      ? Math.round(
          (window.scrollY /
            (document.documentElement.scrollHeight - document.documentElement.clientHeight)) *
            100,
        )
      : 0
  progressStore.updateProgress({
    sourceId,
    bookId,
    chapterId: chapter.value.id,
    chapterTitle: chapter.value.title,
    chapterIndex: chapter.value.index,
    scrollPercent,
  })
}

onMounted(async () => {
  await loadChapter()
  loadToc()
  window.addEventListener('scroll', updateScrollProgress, { passive: true })
})

onUnmounted(() => {
  saveProgress()
  window.removeEventListener('scroll', updateScrollProgress)
})
</script>

<style scoped>
.chapter-view {
  min-height: 100dvh;
  position: relative;
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}

.reading-progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  height: 2px;
  background: linear-gradient(90deg, #4f6ef7, #9b6fe8);
  z-index: 300;
  transition: width 0.1s linear;
  pointer-events: none;
}

.chapter-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}

.chapter-content {
  padding: 16px;
  max-width: 700px;
  margin: 0 auto;
}

.chapter-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 20px;
  line-height: 1.4;
}

.chapter-body :deep(p) {
  margin: 0 0 1em 0;
  text-indent: 2em;
}

.chapter-nav-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 0 16px;
  border-top: 1px solid rgba(128, 128, 128, 0.15);
  margin-top: 16px;
}

.nav-disabled {
  font-size: 13px;
  color: var(--color-text-disabled);
}

.toc-popup {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.toc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.toc-loading-inner {
  display: flex;
  justify-content: center;
  padding: 32px;
}

.toc-active :deep(.van-cell__title) {
  color: var(--color-primary);
  font-weight: 600;
}

.settings-panel {
  padding: 20px 16px;
  padding-bottom: calc(20px + env(safe-area-inset-bottom));
}

.settings-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 20px;
  text-align: center;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.settings-label {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.settings-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-value {
  font-size: 14px;
  min-width: 44px;
  text-align: center;
}

.theme-options {
  display: flex;
  gap: 8px;
}

.theme-option {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  border: 2px solid transparent;
  cursor: pointer;
}

.theme-option.active {
  border-color: var(--color-primary);
}
</style>
