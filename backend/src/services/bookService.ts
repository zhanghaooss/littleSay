import type { Redis } from 'ioredis'
import type { BookDetail } from '@shared/book'
import type { ChapterItem } from '@shared/chapter'
import { get, set } from '../cache/cacheHelper'
import { getAdapter } from '../scrapers/registry'
import { ScraperError } from '../scrapers/base/ISourceAdapter'

const BOOK_DETAIL_TTL = 60 * 30    // 30 minutes
const TOC_TTL = 60 * 10            // 10 minutes

function bookCacheKey(sourceId: string, bookId: string): string {
  return `book:${sourceId}:${bookId}`
}

function tocCacheKey(sourceId: string, bookId: string): string {
  return `toc:${sourceId}:${bookId}`
}

export async function getBookDetail(
  redis: Redis | null,
  sourceId: string,
  bookId: string,
): Promise<BookDetail> {
  const cacheKey = bookCacheKey(sourceId, bookId)
  const cached = await get<BookDetail>(redis, cacheKey)
  if (cached !== null) return cached

  const adapter = getAdapter(sourceId)
  if (!adapter) {
    throw new ScraperError(`Source '${sourceId}' not found`, sourceId)
  }

  const detail = await adapter.getBookDetail(bookId)
  await set(redis, cacheKey, detail, BOOK_DETAIL_TTL)
  return detail
}

export async function getTableOfContents(
  redis: Redis | null,
  sourceId: string,
  bookId: string,
  order: 'asc' | 'desc' = 'asc',
): Promise<ChapterItem[]> {
  const cacheKey = tocCacheKey(sourceId, bookId)
  const cached = await get<ChapterItem[]>(redis, cacheKey)

  let chapters: ChapterItem[]
  if (cached !== null) {
    chapters = cached
  } else {
    const adapter = getAdapter(sourceId)
    if (!adapter) {
      throw new ScraperError(`Source '${sourceId}' not found`, sourceId)
    }
    chapters = await adapter.getTableOfContents(bookId)
    await set(redis, cacheKey, chapters, TOC_TTL)
  }

  if (order === 'desc') {
    return [...chapters].reverse()
  }
  return chapters
}
