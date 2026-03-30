import type { SearchBookItem } from '@shared/search'
import type { AlternateSource } from '@shared/book'

/**
 * Normalize a string for deduplication:
 * - Trim whitespace
 * - Convert fullwidth chars to halfwidth
 * - Lowercase
 */
export function normalizeTitle(str: string): string {
  return str
    .trim()
    .replace(/[\uff01-\uff5e]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
    )
    .replace(/\u3000/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

/**
 * Create a deduplication fingerprint from title + author.
 */
export function createFingerprint(title: string, author: string): string {
  return `${normalizeTitle(title)}||${normalizeTitle(author)}`
}

/**
 * Deduplicate a list of SearchBookItems.
 * Items with the same normalized (title + author) key are merged:
 * - The first encountered item is kept as the primary entry.
 * - Subsequent items are added to alternateSources on the BookDetail level,
 *   but since SearchBookItem does not have alternateSources, we attach them
 *   via a custom extension handled in the search service.
 *
 * Returns items with an additional _alternateSources field for the service layer.
 */
export interface SearchBookItemWithAlts extends SearchBookItem {
  _alternateSources: AlternateSource[]
}

export function deduplicateResults(
  items: SearchBookItem[],
): SearchBookItemWithAlts[] {
  const map = new Map<string, SearchBookItemWithAlts>()

  for (const item of items) {
    const key = createFingerprint(item.title, item.author)
    const existing = map.get(key)

    if (!existing) {
      map.set(key, {
        ...item,
        _alternateSources: [],
      })
    } else {
      // Merge as alternate source
      existing._alternateSources.push({
        sourceId: item.sourceId,
        sourceName: item.sourceName,
        bookId: item.id,
      })
    }
  }

  return Array.from(map.values())
}
