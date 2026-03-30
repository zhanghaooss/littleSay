export interface ReadingProgress {
  bookId: string
  sourceId: string
  chapterId: string
  chapterTitle: string
  chapterIndex: number
  scrollPercent: number
  updatedAt: string
}

export interface UpdateProgressParams {
  sourceId: string
  bookId: string
  chapterId: string
  chapterTitle: string
  chapterIndex: number
  scrollPercent: number
}
