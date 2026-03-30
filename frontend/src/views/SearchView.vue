<template>
  <div class="search-view page-container">
    <!-- Sticky search bar -->
    <div class="search-header">
      <van-icon name="arrow-left" class="search-header__back" @click="router.back()" />
      <van-search
        v-model="inputKeyword"
        placeholder="搜索小说名、作者名"
        show-action
        action-text="搜索"
        class="header-search"
        @search="handleSearch"
        @click-action="handleSearch"
      />
    </div>

    <!-- Skeleton when first loading -->
    <SkeletonList v-if="store.loading && store.results.length === 0" :count="6" />

    <!-- Error state -->
    <ErrorState
      v-else-if="store.error && store.results.length === 0"
      :message="store.error"
      :on-retry="() => store.doSearch(store.keyword)"
    />

    <!-- Results list with infinite scroll -->
    <van-list
      v-else
      v-model:loading="listLoading"
      :finished="!store.hasMore"
      finished-text="没有更多了"
      @load="handleLoadMore"
    >
      <BookCard
        v-for="item in store.results"
        :key="`${item.sourceId}_${item.id}`"
        :item="item"
        @click="goToDetail(item)"
      />
    </van-list>

    <!-- Empty result -->
    <van-empty
      v-if="!store.loading && store.results.length === 0 && !store.error && searched"
      description="未找到相关小说"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSearchStore } from '@/stores/search'
import type { SearchBookItem } from '@shared/search'
import BookCard from '@/components/common/BookCard.vue'
import SkeletonList from '@/components/common/SkeletonList.vue'
import ErrorState from '@/components/common/ErrorState.vue'

const router = useRouter()
const route = useRoute()
const store = useSearchStore()

const inputKeyword = ref('')
const listLoading = ref(false)
const searched = ref(false)

onMounted(async () => {
  const q = route.query.q
  if (typeof q === 'string' && q.trim()) {
    inputKeyword.value = q.trim()
    await store.doSearch(q.trim())
    searched.value = true
  }
})

watch(
  () => route.query.q,
  async (q) => {
    if (typeof q === 'string' && q.trim() && q.trim() !== store.keyword) {
      inputKeyword.value = q.trim()
      await store.doSearch(q.trim())
      searched.value = true
    }
  },
)

function handleSearch() {
  const kw = inputKeyword.value.trim()
  if (!kw) return
  router.replace({ path: '/search', query: { q: kw } })
}

async function handleLoadMore() {
  listLoading.value = true
  await store.loadMore()
  listLoading.value = false
}

function goToDetail(item: SearchBookItem) {
  const rawBookId = item.id.replace(`${item.sourceId}_`, '')
  router.push(`/book/${item.sourceId}/${rawBookId}`)
}
</script>

<style scoped>
.search-view {
  background-color: var(--color-bg);
}

.search-header {
  position: sticky;
  top: 0;
  z-index: 10;
  padding-top: var(--safe-area-top);
  background-color: var(--color-bg-white);
  display: flex;
  align-items: center;
}

.search-header__back {
  flex-shrink: 0;
  padding: 0 12px;
  font-size: 18px;
  color: var(--color-text-primary);
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.header-search {
  flex: 1;
  padding: 0;
}
</style>
