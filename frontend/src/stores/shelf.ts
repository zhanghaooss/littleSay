import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ShelfItem, AddShelfParams } from '@shared/shelf'
import { getShelf, addToShelf, removeFromShelf } from '@/api/shelf'

export const useShelfStore = defineStore('shelf', () => {
  const items = ref<ShelfItem[]>([])
  const loading = ref(false)

  // Set of "sourceId_bookId" strings for O(1) lookup
  const shelfIds = computed<Set<string>>(() => {
    return new Set(items.value.map((item) => `${item.sourceId}_${item.bookId}`))
  })

  async function fetchShelf() {
    loading.value = true
    try {
      items.value = await getShelf()
    } finally {
      loading.value = false
    }
  }

  async function addBook(params: AddShelfParams): Promise<ShelfItem> {
    const newItem = await addToShelf(params)
    items.value.unshift(newItem)
    return newItem
  }

  async function removeBook(sourceId: string, bookId: string) {
    await removeFromShelf(sourceId, bookId)
    items.value = items.value.filter(
      (item) => !(item.sourceId === sourceId && item.bookId === bookId),
    )
  }

  function isInShelf(sourceId: string, bookId: string): boolean {
    return shelfIds.value.has(`${sourceId}_${bookId}`)
  }

  return {
    items,
    loading,
    shelfIds,
    fetchShelf,
    addBook,
    removeBook,
    isInShelf,
  }
})
