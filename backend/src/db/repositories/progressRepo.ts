import type { Database } from 'better-sqlite3'
import type { ReadingProgress, UpdateProgressParams } from '@shared/progress'

interface ProgressRow {
  id: number
  source_id: string
  book_id: string
  chapter_id: string
  chapter_title: string
  chapter_index: number
  scroll_percent: number
  updated_at: string
}

function rowToProgress(row: ProgressRow): ReadingProgress {
  return {
    sourceId: row.source_id,
    bookId: row.book_id,
    chapterId: row.chapter_id,
    chapterTitle: row.chapter_title,
    chapterIndex: row.chapter_index,
    scrollPercent: row.scroll_percent,
    updatedAt: row.updated_at,
  }
}

export function findOne(
  db: Database,
  sourceId: string,
  bookId: string,
): ReadingProgress | null {
  const stmt = db.prepare<[string, string], ProgressRow>(
    'SELECT * FROM reading_progress WHERE source_id = ? AND book_id = ?',
  )
  const row = stmt.get(sourceId, bookId)
  return row ? rowToProgress(row) : null
}

export function upsert(db: Database, params: UpdateProgressParams): void {
  const stmt = db.prepare<[string, string, string, string, number, number]>(`
    INSERT INTO reading_progress
      (source_id, book_id, chapter_id, chapter_title, chapter_index, scroll_percent, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(source_id, book_id) DO UPDATE SET
      chapter_id    = excluded.chapter_id,
      chapter_title = excluded.chapter_title,
      chapter_index = excluded.chapter_index,
      scroll_percent = excluded.scroll_percent,
      updated_at    = datetime('now')
  `)
  stmt.run(
    params.sourceId,
    params.bookId,
    params.chapterId,
    params.chapterTitle,
    params.chapterIndex,
    params.scrollPercent,
  )
}
