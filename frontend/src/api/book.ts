import { http } from './http'
import type { BookDetail } from '@shared/book'
import type { ChapterItem } from '@shared/chapter'

export function getBookDetail(sourceId: string, bookId: string): Promise<BookDetail> {
  return http.get(`/book/${sourceId}/${bookId}`) as unknown as Promise<BookDetail>
}

export function getTableOfContents(
  sourceId: string,
  bookId: string,
  order: 'asc' | 'desc' = 'asc',
): Promise<ChapterItem[]> {
  return http.get(`/book/${sourceId}/${bookId}/toc`, {
    params: { order },
  }) as unknown as Promise<ChapterItem[]>
}
