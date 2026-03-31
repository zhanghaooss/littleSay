<template>
  <div class="home-view page-container">
    <!-- Brand header -->
    <div class="home-header">
      <div class="brand-area">
        <p class="brand-name">LittleSay</p>
        <p class="brand-slogan">发现好故事</p>
      </div>
      <div class="search-wrap">
        <van-search
          v-model="inputKeyword"
          placeholder="搜索小说名、作者名"
          show-action
          action-text="搜索"
          shape="round"
          @search="handleSearch"
          @click-action="handleSearch"
        />
      </div>
    </div>

    <!-- History section -->
    <div v-if="store.history.length > 0" class="history-section">
      <div class="history-header">
        <span class="history-title">搜索历史</span>
        <van-icon name="delete-o" class="history-clear-btn" @click="handleClearHistory" />
      </div>
      <div class="history-tags">
        <van-tag
          v-for="word in store.history"
          :key="word"
          class="history-tag"
          round
          @click="handleHistoryClick(word)"
        >
          {{ word }}
        </van-tag>
      </div>
    </div>

    <!-- Empty state when no history -->
    <div v-else class="home-empty">
      <van-empty description="搜索您感兴趣的小说" />
    </div>

    <BottomTabBar />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSearchStore } from '@/stores/search'
import { clearSearchHistory } from '@/api/search'
import BottomTabBar from '@/components/common/BottomTabBar.vue'

const router = useRouter()
const store = useSearchStore()

const inputKeyword = ref('')

onMounted(() => {
  store.loadHistory()
})

function handleSearch() {
  const kw = inputKeyword.value.trim()
  if (!kw) return
  router.push({ path: '/search', query: { q: kw } })
}

function handleHistoryClick(word: string) {
  inputKeyword.value = word
  router.push({ path: '/search', query: { q: word } })
}

function handleClearHistory() {
  clearSearchHistory()
  store.loadHistory()
}
</script>

<style scoped>
.home-view {
  background-color: var(--color-bg);
}

.home-header {
  background: linear-gradient(135deg, #3a56e8 0%, #6b48d6 100%);
  padding-top: var(--safe-area-top);
  padding-bottom: 4px;
}

.brand-area {
  padding: 20px 20px 12px;
}

.brand-name {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 1px;
}

.brand-slogan {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 2px;
}

.search-wrap {
  padding: 0 8px 8px;
}

.search-wrap :deep(.van-search) {
  background-color: transparent;
  padding: 0;
}

.search-wrap :deep(.van-search__content) {
  background-color: rgba(255, 255, 255, 0.95);
}

.history-section {
  padding: 16px;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.history-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.history-clear-btn {
  font-size: 18px;
  color: var(--color-text-secondary);
  padding: 4px;
}

.history-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.history-tag {
  cursor: pointer;
  background-color: var(--color-bg-white);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  padding: 4px 12px;
  font-size: 13px;
}

.home-empty {
  padding-top: 60px;
}
</style>
