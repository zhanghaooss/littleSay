import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ReadingProgress, UpdateProgressParams } from '@shared/progress'
import { http } from '@/api/http'

export const useProgressStore = defineStore('progress', () => {
  const progressMap = ref<Record<string, ReadingProgress>>({})

  function progressKey(sourceId: string, bookId: string): string {
    return `${sourceId}_${bookId}`
  }

  async function fetchProgress(sourceId: string, bookId: string): Promise<ReadingProgress | null> {
    try {
      const data = (await (
        http.get(`/progress/${sourceId}/${bookId}`) as unknown as Promise<ReadingProgress | null>
      ))
      if (data) {
        progressMap.value[progressKey(sourceId, bookId)] = data
      }
      return data
    } catch {
      return null
    }
  }

  async function updateProgress(params: UpdateProgressParams): Promise<void> {
    try {
      const data = await (
        http.post('/progress', params) as unknown as Promise<ReadingProgress>
      )
      progressMap.value[progressKey(params.sourceId, params.bookId)] = data
    } catch {
      // silently fail — progress update is non-critical
    }
  }

  function getProgress(sourceId: string, bookId: string): ReadingProgress | undefined {
    return progressMap.value[progressKey(sourceId, bookId)]
  }

  return {
    progressMap,
    fetchProgress,
    updateProgress,
    getProgress,
  }
})
