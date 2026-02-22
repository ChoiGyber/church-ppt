import { readFileSync, existsSync, readdirSync } from 'fs'
import { join, basename } from 'path'
import { app } from 'electron'
import MDBReader from 'mdb-reader'
import { getDatabase, saveDatabase } from '../db/connection'
import { ensureBooksExist } from '../db/bible.repository'
import type { BibleVersion } from '../../src/types'

interface MdbRow {
  BOOK: number
  CHAPTER: number
  VERSE: number
  BIBLETEXT: string
}

const MDB_FILE_MAP: Record<string, BibleVersion> = {
  '개역개정.mdb': 'krv',
  '개역한글.mdb': 'kjv',
  '바른성경.mdb': 'baruen'
}

function getBibleDir(): string {
  // Check app directory first (dev), then resources (packaged)
  const devPath = join(process.cwd(), 'bible')
  if (existsSync(devPath)) return devPath

  const resourcePath = join(app.getAppPath(), 'bible')
  if (existsSync(resourcePath)) return resourcePath

  return ''
}

export function importAllMdbBibles(): void {
  const bibleDir = getBibleDir()
  if (!bibleDir) {
    console.log('[MDB Import] No bible directory found')
    return
  }

  const files = readdirSync(bibleDir).filter((f) => f.endsWith('.mdb'))
  console.log(`[MDB Import] Found ${files.length} MDB files in ${bibleDir}`)

  for (const file of files) {
    const version = MDB_FILE_MAP[file]
    if (!version) {
      console.log(`[MDB Import] Unknown MDB file: ${file}, skipping`)
      continue
    }

    // Check if already imported
    const db = getDatabase()
    const countResult = db.exec(
      `SELECT COUNT(*) FROM bible_verses WHERE version = '${version}'`
    )
    const existingCount = (countResult[0]?.values[0]?.[0] as number) || 0

    if (existingCount > 30000) {
      console.log(`[MDB Import] ${file} → ${version}: already imported (${existingCount} verses), skipping`)
      continue
    }

    const filePath = join(bibleDir, file)
    console.log(`[MDB Import] Importing ${file} → ${version}...`)
    const count = importMdbFile(filePath, version)
    console.log(`[MDB Import] Imported ${count} verses for ${version}`)
  }
}

function importMdbFile(filePath: string, version: BibleVersion): number {
  const buf = readFileSync(filePath)
  const reader = new MDBReader(Buffer.from(buf))

  const table = reader.getTable('BIBLE')
  const data = table.getData() as MdbRow[]

  // Filter out metadata rows (BOOK=0)
  const verses = data.filter((row) => row.BOOK > 0)

  // Ensure books exist
  ensureBooksExist(version)

  // Bulk insert
  const db = getDatabase()
  const stmt = db.prepare(
    'INSERT OR REPLACE INTO bible_verses (version, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'
  )

  let count = 0
  for (const row of verses) {
    if (row.BIBLETEXT && row.BIBLETEXT.trim()) {
      stmt.run([version, row.BOOK, row.CHAPTER, row.VERSE, row.BIBLETEXT.trim()])
      count++
    }
  }

  stmt.free()
  saveDatabase()
  return count
}
