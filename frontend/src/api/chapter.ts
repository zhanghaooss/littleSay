import { http } from './http'
import type { ChapterContent } from '@shared/chapter'

export function getChapterContent(
  sourceId: string,
  chapterId: string,
  bookId: string,
): Promise<ChapterContent> {
  return http.get(`/chapter/${sourceId}/${chapterId}`, { params: { bookId } }) as unknown as Promise<ChapterContent>
}
