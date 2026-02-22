import { ipcMain, dialog } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { extname } from 'path'

const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
}

export function registerFileIpc(): void {
  ipcMain.handle('file:selectDirectory', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: '폴더 선택'
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle(
    'file:selectFile',
    async (_event, filters: { name: string; extensions: string[] }[]) => {
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters,
        title: '파일 선택'
      })
      return result.canceled ? null : result.filePaths[0]
    }
  )

  ipcMain.handle('file:selectImageFile', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: '이미지', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] }],
      title: '이미지 선택'
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('file:selectVideoFile', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: '영상', extensions: ['mp4', 'webm'] }],
      title: '영상 선택'
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('file:readFileAsDataUrl', async (_event, filePath: string) => {
    const buffer = readFileSync(filePath)
    const ext = extname(filePath).toLowerCase()
    const mime = MIME_TYPES[ext] || 'application/octet-stream'
    return `data:${mime};base64,${buffer.toString('base64')}`
  })

  ipcMain.handle('file:saveSlides', async (_event, jsonData: string) => {
    const result = await dialog.showSaveDialog({
      title: '슬라이드 저장',
      defaultPath: 'slides.json',
      filters: [{ name: '슬라이드 파일', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) return null
    writeFileSync(result.filePath, jsonData, 'utf-8')
    return result.filePath
  })

  ipcMain.handle('file:loadSlides', async () => {
    const result = await dialog.showOpenDialog({
      title: '슬라이드 불러오기',
      properties: ['openFile'],
      filters: [{ name: '슬라이드 파일', extensions: ['json'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return null
    const data = readFileSync(result.filePaths[0], 'utf-8')
    return data
  })
}
