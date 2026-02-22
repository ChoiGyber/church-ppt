import { create } from 'zustand'
import type { ProjectionContent } from '@/types'

interface ProjectionState {
  content: ProjectionContent
  isLive: boolean
  // Queue for navigation (e.g. multiple Bible verses, hymn slides)
  queue: ProjectionContent[]
  queueIndex: number
  // Live video device for webcam/capture card background
  liveVideoDeviceId: string | null

  sendToProjection: (content: ProjectionContent) => void
  sendQueueToProjection: (items: ProjectionContent[]) => void
  clearProjection: () => void
  setLive: (live: boolean) => void
  next: () => void
  prev: () => void
  setLiveVideoDeviceId: (deviceId: string | null) => void
}

function sendContent(content: ProjectionContent) {
  window.electronAPI?.display.sendToProjection(content)
}

export const useProjectionStore = create<ProjectionState>()((set, get) => ({
  content: { type: 'clear' },
  isLive: false,
  queue: [],
  queueIndex: 0,
  liveVideoDeviceId: null,

  sendToProjection: (content) => {
    // Single item = queue of 1
    set({ content, isLive: true, queue: [content], queueIndex: 0 })
    sendContent(content)
  },

  sendQueueToProjection: (items) => {
    if (items.length === 0) return
    set({ content: items[0], isLive: true, queue: items, queueIndex: 0 })
    sendContent(items[0])
  },

  clearProjection: () => {
    const clearContent: ProjectionContent = { type: 'clear' }
    set({ content: clearContent, queue: [], queueIndex: 0 })
    sendContent(clearContent)
  },

  setLive: (live) => {
    set({ isLive: live })
    window.electronAPI?.display.toggleProjection(live)
  },

  next: () => {
    const { queue, queueIndex } = get()
    if (queueIndex < queue.length - 1) {
      const newIndex = queueIndex + 1
      const content = queue[newIndex]
      set({ queueIndex: newIndex, content })
      sendContent(content)
    }
  },

  prev: () => {
    const { queue, queueIndex } = get()
    if (queueIndex > 0) {
      const newIndex = queueIndex - 1
      const content = queue[newIndex]
      set({ queueIndex: newIndex, content })
      sendContent(content)
    }
  },

  setLiveVideoDeviceId: (deviceId) => {
    set({ liveVideoDeviceId: deviceId })
    window.electronAPI?.display.sendMediaDeviceToProjection(deviceId)
  }
}))
