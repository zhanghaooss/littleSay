import { http } from './http'
import type { SearchParams, SearchBookItem } from '@shared/search'
import type { PageData } from '@shared/api'

const HISTORY_KEY = 'littlesay_search_history'
const MAX_HISTORY = 20

export function searchBooks(params: SearchParams): Promise<PageData<SearchBookItem>> {
  return http.get('/search', { params }) as unknown as Promise<PageData<SearchBookItem>>
}

export function getSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

export function saveSearchHistory(keyword: string): void {
  const trimmed = keyword.trim()
  if (!trimmed) return
  const history = getSearchHistory().filter((k) => k !== trimmed)
  history.unshift(trimmed)
  const limited = history.slice(0, MAX_HISTORY)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(limited))
}

export function clearSearchHistory(): void {
  localStorage.removeItem(HISTORY_KEY)
}
