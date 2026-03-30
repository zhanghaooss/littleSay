export interface ChapterItem {
  id: string
  title: string
  index: number
  isVip: boolean
}

export interface ChapterRef {
  id: string
  title: string
}

export interface ChapterContent {
  id: string
  title: string
  content: string
  index: number
  prevChapter: ChapterRef | null
  nextChapter: ChapterRef | null
  wordCount: number
}

export interface TocData {
  bookId: string
  sourceId: string
  chapters: ChapterItem[]
}
