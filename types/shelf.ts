export interface ShelfItem {
  id: number
  sourceId: string
  bookId: string
  title: string
  author: string
  cover: string
  latestChapter: string
  createdAt: string
  updatedAt: string
}

export interface AddShelfParams {
  sourceId: string
  bookId: string
  title: string
  author: string
  cover: string
}
