import type { SearchBookItem } from '@shared/search'
import type { BookDetail } from '@shared/book'
import type { ChapterItem, ChapterContent } from '@shared/chapter'

export interface ISourceAdapter {
  readonly sourceId: string
  readonly sourceName: string

  search(keyword: string, page: number): Promise<SearchBookItem[]>
  getBookDetail(bookId: string): Promise<BookDetail>
  getTableOfContents(bookId: string): Promise<ChapterItem[]>
  getChapterContent(chapterId: string, bookId: string): Promise<ChapterContent>
}

export class ScraperError extends Error {
  constructor(
    message: string,
    public readonly sourceId: string,
    public readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'ScraperError'
  }
}
