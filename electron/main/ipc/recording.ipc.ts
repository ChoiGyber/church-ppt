import { ipcMain, dialog, BrowserWindow } from 'electron'
import { join } from 'path'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'

export function registerRecordingIpc(
  getProjectionWindow: () => BrowserWindow | null
): void {
  ipcMain.handle('recording:selectSavePath', async () => {
    const result = await dialog.showOpenDialog({
      title: '녹화 저장 위치 선택',
      properties: ['openDirectory', 'createDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('recording:getDefaultPath', async () => {
    const videosDir = join(
      process.env.USERPROFILE || process.env.HOME || '.',
      'Videos',
      'ChurchPPT'
    )
    if (!existsSync(videosDir)) {
      await mkdir(videosDir, { recursive: true })
    }
    return videosDir
  })

  ipcMain.handle(
    'recording:saveBlob',
    async (_event, arrayBuffer: ArrayBuffer, filePath: string) => {
      const dir = join(filePath, '..')
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true })
      }
      await writeFile(filePath, Buffer.from(arrayBuffer))
    }
  )

  ipcMain.handle('recording:getProjectionSourceId', () => {
    const projWin = getProjectionWindow()
    if (projWin && !projWin.isDestroyed()) {
      return projWin.getMediaSourceId()
    }
    return null
  })
}
