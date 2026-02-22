import initSqlJs, { Database } from 'sql.js'
import { join } from 'path'
import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'

let db: Database | null = null

function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  const dbDir = join(userDataPath, 'db')
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true })
  }
  return join(dbDir, 'church-ppt.db')
}

export async function initDatabase(): Promise<Database> {
  const SQL = await initSqlJs()
  const dbPath = getDbPath()

  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  runMigrations(db)
  saveDatabase()
  return db
}

export function getDatabase(): Database {
  if (!db) throw new Error('Database not initialized')
  return db
}

export function saveDatabase(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  writeFileSync(getDbPath(), buffer)
}

function runMigrations(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS bible_books (
      id INTEGER PRIMARY KEY,
      version TEXT NOT NULL,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      testament TEXT NOT NULL CHECK(testament IN ('old', 'new')),
      chapters INTEGER NOT NULL,
      UNIQUE(version, id)
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS bible_verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version TEXT NOT NULL,
      book INTEGER NOT NULL,
      chapter INTEGER NOT NULL,
      verse INTEGER NOT NULL,
      text TEXT NOT NULL,
      UNIQUE(version, book, chapter, verse)
    )
  `)

  database.run(`
    CREATE INDEX IF NOT EXISTS idx_verses_lookup
    ON bible_verses(version, book, chapter)
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS hymn_directories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS hymn_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number INTEGER,
      title TEXT NOT NULL,
      file_path TEXT NOT NULL UNIQUE,
      directory TEXT NOT NULL,
      slide_count INTEGER DEFAULT 0
    )
  `)

  database.run(`
    CREATE INDEX IF NOT EXISTS idx_hymn_number
    ON hymn_files(number)
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)
}
