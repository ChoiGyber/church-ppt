import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'

export function createProjectionWindow(): BrowserWindow {
  const displays = screen.getAllDisplays()
  const primaryDisplay = screen.getPrimaryDisplay()
  // 세컨드 모니터 = 주 모니터가 아닌 디스플레이
  const secondaryDisplay = displays.find((d) => d.id !== primaryDisplay.id)
  const targetDisplay = secondaryDisplay || primaryDisplay
  const hasSecondary = !!secondaryDisplay

  const win = new BrowserWindow({
    x: targetDisplay.bounds.x,
    y: targetDisplay.bounds.y,
    width: targetDisplay.bounds.width,
    height: targetDisplay.bounds.height,
    frame: false,
    fullscreen: hasSecondary,
    alwaysOnTop: hasSecondary,
    skipTaskbar: true,
    show: false, // 처음엔 숨김, 송출 시 표시
    title: '송출',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'] + '/projection.html')
  } else {
    win.loadFile(join(__dirname, '../renderer/projection.html'))
  }

  return win
}

export function moveToDisplay(win: BrowserWindow, displayId: number): void {
  const displays = screen.getAllDisplays()
  const target = displays.find((d) => d.id === displayId)
  if (!target) return

  // fullscreen 해제 후 이동, 다시 fullscreen
  win.setFullScreen(false)
  win.setBounds(target.bounds)
  // 약간의 딜레이 후 fullscreen (Windows에서 setBounds 후 바로 fullscreen 하면 안될 수 있음)
  setTimeout(() => {
    win.setFullScreen(true)
    win.setAlwaysOnTop(true)
    win.show()
  }, 100)
}

export function getSecondaryDisplayId(): number | null {
  const displays = screen.getAllDisplays()
  const primaryDisplay = screen.getPrimaryDisplay()
  const secondary = displays.find((d) => d.id !== primaryDisplay.id)
  return secondary?.id ?? null
}
