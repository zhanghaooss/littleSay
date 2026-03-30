import fp from 'fastify-plugin'
import Database from 'better-sqlite3'
import type { Database as DatabaseType } from 'better-sqlite3'
import type { FastifyInstance } from 'fastify'
import { mkdirSync, existsSync } from 'fs'
import { dirname } from 'path'
import { config } from '../config/index'

declare module 'fastify' {
  interface FastifyInstance {
    db: DatabaseType
  }
}

const CREATE_TABLES_SQL = `
  CREATE TABLE IF NOT EXISTS shelf (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id   TEXT NOT NULL,
    book_id     TEXT NOT NULL,
    title       TEXT NOT NULL,
    author      TEXT NOT NULL DEFAULT '',
    cover       TEXT NOT NULL DEFAULT '',
    latest_chapter TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(source_id, book_id)
  );

  CREATE TABLE IF NOT EXISTS reading_progress (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id       TEXT NOT NULL,
    book_id         TEXT NOT NULL,
    chapter_id      TEXT NOT NULL,
    chapter_title   TEXT NOT NULL DEFAULT '',
    chapter_index   INTEGER NOT NULL DEFAULT 0,
    scroll_percent  REAL NOT NULL DEFAULT 0,
    updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(source_id, book_id)
  );

  CREATE TABLE IF NOT EXISTS search_history (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword    TEXT NOT NULL UNIQUE,
    count      INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS source_config (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    source_id  TEXT NOT NULL UNIQUE,
    enabled    INTEGER NOT NULL DEFAULT 1,
    priority   INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`

async function plugin(fastify: FastifyInstance) {
  const dbPath = config.sqlitePath

  // Ensure data directory exists
  const dir = dirname(dbPath)
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }

  let db: DatabaseType
  try {
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    db.exec(CREATE_TABLES_SQL)
    fastify.log.info(`SQLite database opened at ${dbPath}`)
  } catch (err) {
    fastify.log.error({ err }, 'Failed to initialize SQLite database')
    process.exit(1)
  }

  fastify.decorate('db', db)

  fastify.addHook('onClose', () => {
    fastify.log.info('Closing SQLite connection')
    db.close()
  })
}

export const sqlitePlugin = fp(plugin, {
  name: 'sqlite',
})
