import { ipcMain } from 'electron'
import { parsePptx } from '../services/pptx-parser.service'

export function registerPptxIpc(): void {
  ipcMain.handle('pptx:parse', async (_event, filePath: string) => {
    return parsePptx(filePath)
  })
}
