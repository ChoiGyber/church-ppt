import { ipcMain } from 'electron'
import * as hymnRepo from '../db/hymn.repository'
import { scanDirectory } from '../services/hymn-scanner.service'
import { parsePptx } from '../services/pptx-parser.service'

export function registerHymnIpc(): void {
  ipcMain.handle('hymn:scanDirectory', async (_event, dirPath: string) => {
    try {
      const files = scanDirectory(dirPath)
      console.log(`Scanned ${dirPath}: found ${files.length} pptx files`)
      hymnRepo.clearDirectoryHymns(dirPath)
      for (const file of files) {
        hymnRepo.upsertHymnFile(file)
      }
      hymnRepo.saveAll()
      return hymnRepo.getHymns()
    } catch (e) {
      console.error('Failed to scan directory:', e)
      return []
    }
  })

  ipcMain.handle('hymn:getHymns', () => {
    return hymnRepo.getHymns()
  })

  ipcMain.handle('hymn:parseHymn', async (_event, filePath: string) => {
    try {
      console.log(`Parsing PPTX: ${filePath}`)
      const slides = await parsePptx(filePath)
      console.log(`Parsed ${slides.length} slides from ${filePath}`)
      return slides
    } catch (e) {
      console.error(`Failed to parse PPTX ${filePath}:`, e)
      return []
    }
  })

  ipcMain.handle('hymn:addDirectory', async (_event, dirPath: string) => {
    try {
      hymnRepo.addDirectory(dirPath)
      const files = scanDirectory(dirPath)
      console.log(`Added directory ${dirPath}: found ${files.length} pptx files`)
      hymnRepo.clearDirectoryHymns(dirPath)
      for (const file of files) {
        hymnRepo.upsertHymnFile(file)
      }
      hymnRepo.saveAll()
    } catch (e) {
      console.error('Failed to add directory:', e)
    }
  })

  ipcMain.handle('hymn:removeDirectory', async (_event, dirPath: string) => {
    hymnRepo.removeDirectory(dirPath)
  })

  ipcMain.handle('hymn:getDirectories', () => {
    return hymnRepo.getDirectories()
  })
}
