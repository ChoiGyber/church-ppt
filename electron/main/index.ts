import { app, BrowserWindow, session, protocol, net } from 'electron'
import { createEditorWindow } from './windows/editorWindow'
import { createProjectionWindow } from './windows/projectionWindow'
import { registerAllIpcHandlers } from './ipc'
import { initDatabase } from './db/connection'
import { seedBibleData } from './db/bible-seed'
import { importAllMdbBibles } from './services/mdb-bible-import.service'
import { pathToFileURL } from 'url'

// Register custom protocol for serving local media files
protocol.registerSchemesAsPrivileged([
  { scheme: 'local-media', privileges: { stream: true, bypassCSP: true, supportFetchAPI: true } }
])

let editorWindow: BrowserWindow | null = null
let projectionWindow: BrowserWindow | null = null

async function createWindows() {
  // Handle local-media:// protocol → serve local files
  protocol.handle('local-media', (request) => {
    // URL format: local-media://file/C:/path/to/video.mp4
    const filePath = decodeURIComponent(request.url.replace('local-media://file/', ''))
    return net.fetch(pathToFileURL(filePath).href)
  })
  // Grant media permissions (camera, microphone, screen capture)
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    console.log('[Permission] Request:', permission)
    // Allow all media-related permissions
    callback(true)
  })
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, _requestingOrigin, _details) => {
    console.log('[Permission] Check:', permission)
    return true
  })

  await initDatabase()
  seedBibleData()
  importAllMdbBibles()
  registerAllIpcHandlers(() => projectionWindow)

  editorWindow = createEditorWindow()
  projectionWindow = createProjectionWindow()

  editorWindow.on('closed', () => {
    editorWindow = null
    if (projectionWindow && !projectionWindow.isDestroyed()) {
      projectionWindow.close()
    }
    projectionWindow = null
  })

  projectionWindow.on('closed', () => {
    projectionWindow = null
  })
}

app.whenReady().then(createWindows)

app.on('window-all-closed', () => {
  app.quit()
})
