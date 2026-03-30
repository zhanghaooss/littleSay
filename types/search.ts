export interface SearchBookItem {
  id: string
  sourceId: string
  sourceName: string
  title: string
  author: string
  cover: string
  category: string
  status: 'ongoing' | 'completed' | 'unknown'
  latestChapter: string
  updatedAt: string
  wordCount: number
}

export interface SearchParams {
  q: string
  page?: number
  pageSize?: number
  sources?: string
}
