import type { Database } from 'better-sqlite3'
import type { ShelfItem, AddShelfParams } from '@shared/shelf'

interface ShelfRow {
  id: number
  source_id: string
  book_id: string
  title: string
  author: string
  cover: string
  latest_chapter: string
  created_at: string
  updated_at: string
}

function rowToShelfItem(row: ShelfRow): ShelfItem {
  return {
    id: row.id,
    sourceId: row.source_id,
    bookId: row.book_id,
    title: row.title,
    author: row.author,
    cover: row.cover,
    latestChapter: row.latest_chapter,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function findAll(db: Database): ShelfItem[] {
  const stmt = db.prepare<[], ShelfRow>(
    'SELECT * FROM shelf ORDER BY updated_at DESC',
  )
  return stmt.all().map(rowToShelfItem)
}

export function findOne(
  db: Database,
  sourceId: string,
  bookId: string,
): ShelfItem | null {
  const stmt = db.prepare<[string, string], ShelfRow>(
    'SELECT * FROM shelf WHERE source_id = ? AND book_id = ?',
  )
  const row = stmt.get(sourceId, bookId)
  return row ? rowToShelfItem(row) : null
}

export function insert(db: Database, params: AddShelfParams): ShelfItem {
  const stmt = db.prepare<[string, string, string, string, string]>(`
    INSERT INTO shelf (source_id, book_id, title, author, cover)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_id, book_id) DO UPDATE SET
      title = excluded.title,
      author = excluded.author,
      cover = excluded.cover,
      updated_at = datetime('now')
  `)
  stmt.run(params.sourceId, params.bookId, params.title, params.author, params.cover)

  const inserted = findOne(db, params.sourceId, params.bookId)
  if (!inserted) {
    throw new Error('Failed to insert shelf item')
  }
  return inserted
}

export function remove(db: Database, sourceId: string, bookId: string): void {
  const stmt = db.prepare<[string, string]>(
    'DELETE FROM shelf WHERE source_id = ? AND book_id = ?',
  )
  stmt.run(sourceId, bookId)
}
