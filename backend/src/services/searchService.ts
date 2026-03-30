import type { SearchBookItem } from '@shared/search'
import { getAllAdapters } from '../scrapers/registry'
import { deduplicateResults } from '../utils/dedup'

/**
 * Aggregate search across all registered adapters.
 * Uses Promise.allSettled so a failing source doesn't break the whole search.
 * Results are deduplicated by normalized title + author.
 */
export async function searchBooks(
  keyword: string,
  page: number,
): Promise<SearchBookItem[]> {
  const adapters = getAllAdapters()

  if (adapters.length === 0) {
    return []
  }

  const settled = await Promise.allSettled(
    adapters.map((adapter) => adapter.search(keyword, page)),
  )

  const allItems: SearchBookItem[] = []
  for (const result of settled) {
    if (result.status === 'fulfilled') {
      allItems.push(...result.value)
    } else {
      console.error('[searchService] adapter rejected:', result.reason)
    }
  }

  const deduplicated = deduplicateResults(allItems)

  // Return plain SearchBookItem[] (strip internal _alternateSources)
  return deduplicated.map(({ _alternateSources: _ignored, ...item }) => item)
}
