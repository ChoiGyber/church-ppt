import { getDatabase, saveDatabase } from './connection'
import type { HymnFile } from '../../src/types'

export function addDirectory(dirPath: string): void {
  const db = getDatabase()
  db.run('INSERT OR IGNORE INTO hymn_directories (path) VALUES (?)', [dirPath])
  saveDatabase()
}

export function removeDirectory(dirPath: string): void {
  const db = getDatabase()
  db.run('DELETE FROM hymn_directories WHERE path = ?', [dirPath])
  db.run('DELETE FROM hymn_files WHERE directory = ?', [dirPath])
  saveDatabase()
}

export function getDirectories(): string[] {
  const db = getDatabase()
  const results = db.exec('SELECT path FROM hymn_directories ORDER BY path')
  if (!results[0]) return []
  return results[0].values.map((row) => row[0] as string)
}

export function upsertHymnFile(hymn: Omit<HymnFile, 'id'>): void {
  const db = getDatabase()
  db.run(
    `INSERT OR REPLACE INTO hymn_files (number, title, file_path, directory, slide_count)
     VALUES (?, ?, ?, ?, ?)`,
    [hymn.number, hymn.title, hymn.filePath, hymn.directory, hymn.slideCount]
  )
}

export function getHymns(): HymnFile[] {
  const db = getDatabase()
  const results = db.exec(
    'SELECT id, number, title, file_path, directory, slide_count FROM hymn_files ORDER BY number, title'
  )
  if (!results[0]) return []
  return results[0].values.map((row) => ({
    id: row[0] as number,
    number: row[1] as number | null,
    title: row[2] as string,
    filePath: row[3] as string,
    directory: row[4] as string,
    slideCount: row[5] as number
  }))
}

export function clearDirectoryHymns(dirPath: string): void {
  const db = getDatabase()
  db.run('DELETE FROM hymn_files WHERE directory = ?', [dirPath])
}

export function saveAll(): void {
  saveDatabase()
}
