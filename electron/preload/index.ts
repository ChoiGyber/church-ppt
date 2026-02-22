import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronAPI } from '../../src/types'

const electronAPI: ElectronAPI = {
  bible: {
    getBooks: (version) => ipcRenderer.invoke('bible:getBooks', version),
    getVerses: (version, book, chapter) =>
      ipcRenderer.invoke('bible:getVerses', version, book, chapter),
    search: (version, query) => ipcRenderer.invoke('bible:search', version, query),
    getChapterCount: (version, book) =>
      ipcRenderer.invoke('bible:getChapterCount', version, book),
    getVerseCount: (version, book, chapter) =>
      ipcRenderer.invoke('bible:getVerseCount', version, book, chapter),
    importTextFile: (version) => ipcRenderer.invoke('bible:importTextFile', version),
    getVerseTotal: (version) => ipcRenderer.invoke('bible:getVerseTotal', version)
  },
  hymn: {
    scanDirectory: (dirPath) => ipcRenderer.invoke('hymn:scanDirectory', dirPath),
    getHymns: () => ipcRenderer.invoke('hymn:getHymns'),
    parseHymn: (filePath) => ipcRenderer.invoke('hymn:parseHymn', filePath),
    addDirectory: (dirPath) => ipcRenderer.invoke('hymn:addDirectory', dirPath),
    removeDirectory: (dirPath) => ipcRenderer.invoke('hymn:removeDirectory', dirPath),
    getDirectories: () => ipcRenderer.invoke('hymn:getDirectories')
  },
  file: {
    selectDirectory: () => ipcRenderer.invoke('file:selectDirectory'),
    selectFile: (filters) => ipcRenderer.invoke('file:selectFile', filters),
    selectImageFile: () => ipcRenderer.invoke('file:selectImageFile'),
    selectVideoFile: () => ipcRenderer.invoke('file:selectVideoFile'),
    readFileAsDataUrl: (filePath) => ipcRenderer.invoke('file:readFileAsDataUrl', filePath),
    saveSlides: (jsonData) => ipcRenderer.invoke('file:saveSlides', jsonData),
    loadSlides: () => ipcRenderer.invoke('file:loadSlides')
  },
  display: {
    getDisplays: () => ipcRenderer.invoke('display:getDisplays'),
    setProjectionDisplay: (displayId) =>
      ipcRenderer.invoke('display:setProjectionDisplay', displayId),
    sendToProjection: (content) => ipcRenderer.invoke('display:sendToProjection', content),
    toggleProjection: (show) => ipcRenderer.invoke('display:toggleProjection', show),
    sendMediaDeviceToProjection: (deviceId) =>
      ipcRenderer.invoke('display:sendMediaDeviceToProjection', deviceId)
  },
  recording: {
    selectSavePath: () => ipcRenderer.invoke('recording:selectSavePath'),
    getDefaultPath: () => ipcRenderer.invoke('recording:getDefaultPath'),
    saveBlob: (arrayBuffer, filePath) =>
      ipcRenderer.invoke('recording:saveBlob', arrayBuffer, filePath),
    getProjectionSourceId: () => ipcRenderer.invoke('recording:getProjectionSourceId')
  },
  settings: {
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    delete: (key) => ipcRenderer.invoke('settings:delete', key)
  },
  onProjectionContent: (callback) => {
    ipcRenderer.on('projection:content', (_event, content) => callback(content))
  },
  onProjectionMediaDevice: (callback) => {
    ipcRenderer.on('projection:mediaDevice', (_event, deviceId) => callback(deviceId))
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
