import { ipcMain, dialog } from 'electron'
import { readFileSync } from 'fs'
import * as bibleRepo from '../db/bible.repository'
import type { BibleVersion } from '../../src/types'

export function registerBibleIpc(): void {
  ipcMain.handle('bible:getBooks', (_event, version: BibleVersion) => {
    return bibleRepo.getBooks(version)
  })

  ipcMain.handle(
    'bible:getVerses',
    (_event, version: BibleVersion, book: number, chapter: number) => {
      const verses = bibleRepo.getVerses(version, book, chapter)
      console.log(`[Bible] getVerses: version=${version}, book=${book}, chapter=${chapter} → ${verses.length} verses`)
      return verses
    }
  )

  ipcMain.handle('bible:search', (_event, version: BibleVersion, query: string) => {
    console.log(`[Bible] Search: version=${version}, query="${query}"`)
    const results = bibleRepo.searchVerses(version, query)
    console.log(`[Bible] Search results: ${results.length} verses found`)
    return results
  })

  ipcMain.handle(
    'bible:getChapterCount',
    (_event, version: BibleVersion, book: number) => {
      return bibleRepo.getChapterCount(version, book)
    }
  )

  ipcMain.handle(
    'bible:getVerseCount',
    (_event, version: BibleVersion, book: number, chapter: number) => {
      return bibleRepo.getVerseCount(version, book, chapter)
    }
  )

  ipcMain.handle('bible:importTextFile', async (_event, version: BibleVersion) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: '텍스트 파일', extensions: ['txt', 'csv', 'tsv'] }],
      title: '성경 텍스트 파일 가져오기'
    })
    if (result.canceled || !result.filePaths[0]) return { success: false, count: 0 }

    try {
      const content = readFileSync(result.filePaths[0], 'utf-8')
      const count = bibleRepo.importBibleText(version, content)
      console.log(`[Bible] Imported ${count} verses for ${version} from ${result.filePaths[0]}`)
      return { success: true, count }
    } catch (e) {
      console.error('[Bible] Import failed:', e)
      return { success: false, count: 0 }
    }
  })

  ipcMain.handle('bible:getVerseTotal', (_event, version: BibleVersion) => {
    return bibleRepo.getVerseCount_total(version)
  })
}
