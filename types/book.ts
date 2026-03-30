import type { SearchBookItem } from './search'

export interface AlternateSource {
  sourceId: string
  sourceName: string
  bookId: string
}

export interface BookDetail extends SearchBookItem {
  description: string
  chapterCount: number
  alternateSources: AlternateSource[]
}
