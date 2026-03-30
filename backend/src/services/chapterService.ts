import type { Redis } from 'ioredis'
import type { ChapterContent } from '@shared/chapter'
import { get, set } from '../cache/cacheHelper'
import { getAdapter } from '../scrapers/registry'
import { ScraperError } from '../scrapers/base/ISourceAdapter'

const CHAPTER_TTL = 60 * 60 * 2   // 2 hours

function chapterCacheKey(sourceId: string, chapterId: string): string {
  return `chapter:${sourceId}:${chapterId}`
}

export async function getChapterContent(
  redis: Redis | null,
  sourceId: string,
  chapterId: string,
  bookId: string,
): Promise<ChapterContent> {
  const cacheKey = chapterCacheKey(sourceId, chapterId)
  const cached = await get<ChapterContent>(redis, cacheKey)
  if (cached !== null) return cached

  const adapter = getAdapter(sourceId)
  if (!adapter) {
    throw new ScraperError(`Source '${sourceId}' not found`, sourceId)
  }

  const content = await adapter.getChapterContent(chapterId, bookId)
  await set(redis, cacheKey, content, CHAPTER_TTL)
  return content
}
