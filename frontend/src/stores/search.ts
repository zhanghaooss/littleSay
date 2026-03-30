import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SearchBookItem } from '@shared/search'
import { searchBooks, getSearchHistory, saveSearchHistory } from '@/api/search'

export const useSearchStore = defineStore('search', () => {
  const keyword = ref('')
  const results = ref<SearchBookItem[]>([])
  const page = ref(1)
  const hasMore = ref(false)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const history = ref<string[]>([])

  function loadHistory() {
    history.value = getSearchHistory()
  }

  async function doSearch(kw: string) {
    if (!kw.trim()) return
    keyword.value = kw.trim()
    page.value = 1
    results.value = []
    error.value = null
    loading.value = true
    try {
      const data = await searchBooks({ q: keyword.value, page: 1 })
      results.value = data.list
      hasMore.value = data.hasMore
      page.value = 1
      saveSearchHistory(keyword.value)
      loadHistory()
    } catch (err) {
      error.value = err instanceof Error ? err.message : '搜索失败，请稍后重试'
    } finally {
      loading.value = false
    }
  }

  async function loadMore() {
    if (loading.value || !hasMore.value) return
    loading.value = true
    const nextPage = page.value + 1
    try {
      const data = await searchBooks({ q: keyword.value, page: nextPage })
      results.value.push(...data.list)
      hasMore.value = data.hasMore
      page.value = nextPage
    } catch (err) {
      error.value = err instanceof Error ? err.message : '加载失败，请稍后重试'
    } finally {
      loading.value = false
    }
  }

  function clearResults() {
    results.value = []
    keyword.value = ''
    page.value = 1
    hasMore.value = false
    error.value = null
  }

  return {
    keyword,
    results,
    page,
    hasMore,
    loading,
    error,
    history,
    doSearch,
    loadMore,
    clearResults,
    loadHistory,
  }
})
