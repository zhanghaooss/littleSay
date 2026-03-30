<template>
  <div class="home-view page-container">
    <!-- Header search bar -->
    <div class="home-header">
      <van-search
        v-model="inputKeyword"
        placeholder="搜索小说名、作者名"
        show-action
        action-text="搜索"
        @search="handleSearch"
        @click-action="handleSearch"
      />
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
          plain
          size="medium"
          class="history-tag"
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

    <!-- Bottom tab bar -->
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
  position: sticky;
  top: 0;
  z-index: 10;
  padding-top: var(--safe-area-top);
  background-color: var(--color-bg-white);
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
}

.home-empty {
  padding-top: 60px;
}
</style>
