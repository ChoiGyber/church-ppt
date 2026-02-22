import { BrowserWindow } from 'electron'
import { registerBibleIpc } from './bible.ipc'
import { registerHymnIpc } from './hymn.ipc'
import { registerPptxIpc } from './pptx.ipc'
import { registerFileIpc } from './file.ipc'
import { registerDisplayIpc } from './display.ipc'
import { registerSettingsIpc } from './settings.ipc'
import { registerRecordingIpc } from './recording.ipc'

export function registerAllIpcHandlers(
  getProjectionWindow: () => BrowserWindow | null
): void {
  registerBibleIpc()
  registerHymnIpc()
  registerPptxIpc()
  registerFileIpc()
  registerDisplayIpc(getProjectionWindow)
  registerSettingsIpc()
  registerRecordingIpc(getProjectionWindow)
}
