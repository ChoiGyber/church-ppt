import { ipcMain, screen, BrowserWindow } from 'electron'
import { moveToDisplay, getSecondaryDisplayId } from '../windows/projectionWindow'
import type { ProjectionContent, DisplayInfo } from '../../src/types'

export function registerDisplayIpc(
  getProjectionWindow: () => BrowserWindow | null
): void {
  ipcMain.handle('display:getDisplays', () => {
    const displays = screen.getAllDisplays()
    const primary = screen.getPrimaryDisplay()
    return displays.map(
      (d): DisplayInfo => ({
        id: d.id,
        label: d.id === primary.id ? `주 모니터 (${d.bounds.width}x${d.bounds.height})` : `보조 모니터 (${d.bounds.width}x${d.bounds.height})`,
        bounds: d.bounds,
        isPrimary: d.id === primary.id
      })
    )
  })

  ipcMain.handle('display:setProjectionDisplay', (_event, displayId: number) => {
    const projWin = getProjectionWindow()
    if (projWin) {
      moveToDisplay(projWin, displayId)
    }
  })

  ipcMain.handle('display:sendToProjection', (_event, content: ProjectionContent) => {
    const projWin = getProjectionWindow()
    if (projWin && !projWin.isDestroyed()) {
      // 세컨드 모니터가 있으면 자동으로 표시
      if (!projWin.isVisible()) {
        const secondaryId = getSecondaryDisplayId()
        if (secondaryId !== null) {
          moveToDisplay(projWin, secondaryId)
        } else {
          projWin.show()
        }
      }
      projWin.webContents.send('projection:content', content)
    }
  })

  ipcMain.handle('display:sendMediaDeviceToProjection', (_event, deviceId: string | null) => {
    const projWin = getProjectionWindow()
    if (projWin && !projWin.isDestroyed()) {
      projWin.webContents.send('projection:mediaDevice', deviceId)
    }
  })

  ipcMain.handle('display:toggleProjection', (_event, show: boolean) => {
    const projWin = getProjectionWindow()
    if (projWin && !projWin.isDestroyed()) {
      if (show) {
        const secondaryId = getSecondaryDisplayId()
        if (secondaryId !== null) {
          moveToDisplay(projWin, secondaryId)
        } else {
          projWin.show()
        }
      } else {
        projWin.setFullScreen(false)
        projWin.hide()
      }
    }
  })
}
