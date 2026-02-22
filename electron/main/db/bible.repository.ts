import { getDatabase, saveDatabase } from './connection'
import type { BibleBook, BibleVerse, BibleVersion } from '../../src/types'

// Korean Bible books data
const BIBLE_BOOKS_KRV: Omit<BibleBook, 'id'>[] = [
  // 구약 39권
  { name: '창세기', shortName: '창', testament: 'old', chapters: 50 },
  { name: '출애굽기', shortName: '출', testament: 'old', chapters: 40 },
  { name: '레위기', shortName: '레', testament: 'old', chapters: 27 },
  { name: '민수기', shortName: '민', testament: 'old', chapters: 36 },
  { name: '신명기', shortName: '신', testament: 'old', chapters: 34 },
  { name: '여호수아', shortName: '수', testament: 'old', chapters: 24 },
  { name: '사사기', shortName: '삿', testament: 'old', chapters: 21 },
  { name: '룻기', shortName: '룻', testament: 'old', chapters: 4 },
  { name: '사무엘상', shortName: '삼상', testament: 'old', chapters: 31 },
  { name: '사무엘하', shortName: '삼하', testament: 'old', chapters: 24 },
  { name: '열왕기상', shortName: '왕상', testament: 'old', chapters: 22 },
  { name: '열왕기하', shortName: '왕하', testament: 'old', chapters: 25 },
  { name: '역대상', shortName: '대상', testament: 'old', chapters: 29 },
  { name: '역대하', shortName: '대하', testament: 'old', chapters: 36 },
  { name: '에스라', shortName: '스', testament: 'old', chapters: 10 },
  { name: '느헤미야', shortName: '느', testament: 'old', chapters: 13 },
  { name: '에스더', shortName: '에', testament: 'old', chapters: 10 },
  { name: '욥기', shortName: '욥', testament: 'old', chapters: 42 },
  { name: '시편', shortName: '시', testament: 'old', chapters: 150 },
  { name: '잠언', shortName: '잠', testament: 'old', chapters: 31 },
  { name: '전도서', shortName: '전', testament: 'old', chapters: 12 },
  { name: '아가', shortName: '아', testament: 'old', chapters: 8 },
  { name: '이사야', shortName: '사', testament: 'old', chapters: 66 },
  { name: '예레미야', shortName: '렘', testament: 'old', chapters: 52 },
  { name: '예레미야애가', shortName: '애', testament: 'old', chapters: 5 },
  { name: '에스겔', shortName: '겔', testament: 'old', chapters: 48 },
  { name: '다니엘', shortName: '단', testament: 'old', chapters: 12 },
  { name: '호세아', shortName: '호', testament: 'old', chapters: 14 },
  { name: '요엘', shortName: '욜', testament: 'old', chapters: 3 },
  { name: '아모스', shortName: '암', testament: 'old', chapters: 9 },
  { name: '오바댜', shortName: '옵', testament: 'old', chapters: 1 },
  { name: '요나', shortName: '욘', testament: 'old', chapters: 4 },
  { name: '미가', shortName: '미', testament: 'old', chapters: 7 },
  { name: '나훔', shortName: '나', testament: 'old', chapters: 3 },
  { name: '하박국', shortName: '합', testament: 'old', chapters: 3 },
  { name: '스바냐', shortName: '습', testament: 'old', chapters: 3 },
  { name: '학개', shortName: '학', testament: 'old', chapters: 2 },
  { name: '스가랴', shortName: '슥', testament: 'old', chapters: 14 },
  { name: '말라기', shortName: '말', testament: 'old', chapters: 4 },
  // 신약 27권
  { name: '마태복음', shortName: '마', testament: 'new', chapters: 28 },
  { name: '마가복음', shortName: '막', testament: 'new', chapters: 16 },
  { name: '누가복음', shortName: '눅', testament: 'new', chapters: 24 },
  { name: '요한복음', shortName: '요', testament: 'new', chapters: 21 },
  { name: '사도행전', shortName: '행', testament: 'new', chapters: 28 },
  { name: '로마서', shortName: '롬', testament: 'new', chapters: 16 },
  { name: '고린도전서', shortName: '고전', testament: 'new', chapters: 16 },
  { name: '고린도후서', shortName: '고후', testament: 'new', chapters: 13 },
  { name: '갈라디아서', shortName: '갈', testament: 'new', chapters: 6 },
  { name: '에베소서', shortName: '엡', testament: 'new', chapters: 6 },
  { name: '빌립보서', shortName: '빌', testament: 'new', chapters: 4 },
  { name: '골로새서', shortName: '골', testament: 'new', chapters: 4 },
  { name: '데살로니가전서', shortName: '살전', testament: 'new', chapters: 5 },
  { name: '데살로니가후서', shortName: '살후', testament: 'new', chapters: 3 },
  { name: '디모데전서', shortName: '딤전', testament: 'new', chapters: 6 },
  { name: '디모데후서', shortName: '딤후', testament: 'new', chapters: 4 },
  { name: '디도서', shortName: '딛', testament: 'new', chapters: 3 },
  { name: '빌레몬서', shortName: '몬', testament: 'new', chapters: 1 },
  { name: '히브리서', shortName: '히', testament: 'new', chapters: 13 },
  { name: '야고보서', shortName: '약', testament: 'new', chapters: 5 },
  { name: '베드로전서', shortName: '벧전', testament: 'new', chapters: 5 },
  { name: '베드로후서', shortName: '벧후', testament: 'new', chapters: 3 },
  { name: '요한일서', shortName: '요일', testament: 'new', chapters: 5 },
  { name: '요한이서', shortName: '요이', testament: 'new', chapters: 1 },
  { name: '요한삼서', shortName: '요삼', testament: 'new', chapters: 1 },
  { name: '유다서', shortName: '유', testament: 'new', chapters: 1 },
  { name: '요한계시록', shortName: '계', testament: 'new', chapters: 22 }
]

export function ensureBooksExist(version: BibleVersion): void {
  const db = getDatabase()
  const existing = db.exec(`SELECT COUNT(*) as cnt FROM bible_books WHERE version = '${version}'`)
  const count = existing[0]?.values[0]?.[0] as number

  if (count === 0) {
    const stmt = db.prepare(
      'INSERT OR IGNORE INTO bible_books (id, version, name, short_name, testament, chapters) VALUES (?, ?, ?, ?, ?, ?)'
    )
    BIBLE_BOOKS_KRV.forEach((book, index) => {
      stmt.run([index + 1, version, book.name, book.shortName, book.testament, book.chapters])
    })
    stmt.free()
    saveDatabase()
  }
}

export function getBooks(version: BibleVersion): BibleBook[] {
  ensureBooksExist(version)
  const db = getDatabase()
  const results = db.exec(
    `SELECT id, name, short_name, testament, chapters FROM bible_books WHERE version = '${version}' ORDER BY id`
  )
  if (!results[0]) return []
  return results[0].values.map((row) => ({
    id: row[0] as number,
    name: row[1] as string,
    shortName: row[2] as string,
    testament: row[3] as 'old' | 'new',
    chapters: row[4] as number
  }))
}

export function getVerses(
  version: BibleVersion,
  book: number,
  chapter: number
): BibleVerse[] {
  const db = getDatabase()
  const books = getBooks(version)
  const bookInfo = books.find((b) => b.id === book)
  const bookName = bookInfo?.name || ''

  const results = db.exec(
    `SELECT book, chapter, verse, text FROM bible_verses
     WHERE version = '${version}' AND book = ${book} AND chapter = ${chapter}
     ORDER BY verse`
  )
  if (!results[0]) return []
  return results[0].values.map((row) => ({
    book: row[0] as number,
    chapter: row[1] as number,
    verse: row[2] as number,
    text: row[3] as string,
    bookName
  }))
}

export function searchVerses(version: BibleVersion, query: string): BibleVerse[] {
  const db = getDatabase()
  const books = getBooks(version)

  // First check if query matches a book name pattern like "창세기 1:1" or "창 1:1"
  const refPattern = /^(.+?)\s*(\d+):(\d+)(?:-(\d+))?$/
  const match = query.match(refPattern)

  if (match) {
    const bookQuery = match[1].trim()
    const chapter = parseInt(match[2])
    const verseStart = parseInt(match[3])
    const verseEnd = match[4] ? parseInt(match[4]) : verseStart

    const matchedBook = books.find(
      (b) => b.name === bookQuery || b.shortName === bookQuery
    )

    if (matchedBook) {
      const results = db.exec(
        `SELECT book, chapter, verse, text FROM bible_verses
         WHERE version = '${version}' AND book = ${matchedBook.id}
         AND chapter = ${chapter} AND verse >= ${verseStart} AND verse <= ${verseEnd}
         ORDER BY verse`
      )
      if (!results[0]) return []
      return results[0].values.map((row) => ({
        book: row[0] as number,
        chapter: row[1] as number,
        verse: row[2] as number,
        text: row[3] as string,
        bookName: matchedBook.name
      }))
    }
  }

  // Full text search
  const escaped = query.replace(/'/g, "''")
  const results = db.exec(
    `SELECT book, chapter, verse, text FROM bible_verses
     WHERE version = '${version}' AND text LIKE '%${escaped}%'
     ORDER BY book, chapter, verse LIMIT 100`
  )
  if (!results[0]) return []
  return results[0].values.map((row) => {
    const bookId = row[0] as number
    const bookInfo = books.find((b) => b.id === bookId)
    return {
      book: bookId,
      chapter: row[1] as number,
      verse: row[2] as number,
      text: row[3] as string,
      bookName: bookInfo?.name || ''
    }
  })
}

export function getChapterCount(version: BibleVersion, book: number): number {
  ensureBooksExist(version)
  const db = getDatabase()
  const results = db.exec(
    `SELECT chapters FROM bible_books WHERE version = '${version}' AND id = ${book}`
  )
  if (!results[0]) return 0
  return results[0].values[0][0] as number
}

export function getVerseCount(
  version: BibleVersion,
  book: number,
  chapter: number
): number {
  const db = getDatabase()
  const results = db.exec(
    `SELECT COUNT(*) FROM bible_verses
     WHERE version = '${version}' AND book = ${book} AND chapter = ${chapter}`
  )
  if (!results[0]) return 0
  return results[0].values[0][0] as number
}

export function insertVerse(
  version: BibleVersion,
  book: number,
  chapter: number,
  verse: number,
  text: string
): void {
  const db = getDatabase()
  db.run(
    `INSERT OR REPLACE INTO bible_verses (version, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)`,
    [version, book, chapter, verse, text]
  )
}

export function bulkInsertVerses(
  version: BibleVersion,
  verses: { book: number; chapter: number; verse: number; text: string }[]
): void {
  const db = getDatabase()
  const stmt = db.prepare(
    'INSERT OR REPLACE INTO bible_verses (version, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'
  )
  for (const v of verses) {
    stmt.run([version, v.book, v.chapter, v.verse, v.text])
  }
  stmt.free()
  saveDatabase()
}

export function getVerseCount_total(version: BibleVersion): number {
  const db = getDatabase()
  const results = db.exec(`SELECT COUNT(*) FROM bible_verses WHERE version = '${version}'`)
  if (!results[0]) return 0
  return results[0].values[0][0] as number
}

/**
 * Import Bible text file.
 * Supported formats:
 * 1) "bookName chapter:verse text" per line (e.g., "창세기 1:1 태초에 하나님이...")
 * 2) Tab-separated: "bookId\tchapter\tverse\ttext"
 */
export function importBibleText(version: BibleVersion, content: string): number {
  ensureBooksExist(version)
  const books = getBooks(version)
  const db = getDatabase()
  const stmt = db.prepare(
    'INSERT OR REPLACE INTO bible_verses (version, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'
  )

  let count = 0
  const lines = content.split(/\r?\n/)

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // Try tab-separated format: bookId \t chapter \t verse \t text
    const tabParts = trimmed.split('\t')
    if (tabParts.length >= 4) {
      const bookId = parseInt(tabParts[0])
      const chapter = parseInt(tabParts[1])
      const verse = parseInt(tabParts[2])
      const text = tabParts.slice(3).join('\t').trim()
      if (!isNaN(bookId) && !isNaN(chapter) && !isNaN(verse) && text) {
        stmt.run([version, bookId, chapter, verse, text])
        count++
        continue
      }
    }

    // Try "bookName chapter:verse text" format
    const match = trimmed.match(/^(.+?)\s+(\d+):(\d+)\s+(.+)$/)
    if (match) {
      const bookQuery = match[1].trim()
      const chapter = parseInt(match[2])
      const verse = parseInt(match[3])
      const text = match[4].trim()

      const book = books.find(
        (b) => b.name === bookQuery || b.shortName === bookQuery
      )
      if (book && !isNaN(chapter) && !isNaN(verse) && text) {
        stmt.run([version, book.id, chapter, verse, text])
        count++
      }
    }
  }

  stmt.free()
  saveDatabase()
  return count
}
