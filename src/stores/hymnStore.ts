import { create } from 'zustand'
import type { HymnFile, HymnSlide } from '@/types'

interface HymnState {
  directories: string[]
  hymns: HymnFile[]
  searchQuery: string
  filteredHymns: HymnFile[]
  selectedHymn: HymnFile | null
  hymnSlides: HymnSlide[]
  currentSlideIndex: number
  isLoading: boolean
  isParsing: boolean

  loadDirectories: () => Promise<void>
  addDirectory: () => Promise<void>
  removeDirectory: (path: string) => Promise<void>
  loadHymns: () => Promise<void>
  searchHymns: (query: string) => void
  selectHymn: (hymn: HymnFile) => Promise<void>
  setCurrentSlide: (index: number) => void
}

// Simple Korean consonant matching
function matchesKorean(text: string, query: string): boolean {
  const lower = text.toLowerCase()
  const queryLower = query.toLowerCase()
  if (lower.includes(queryLower)) return true

  // Number search
  if (/^\d+$/.test(query)) return true

  return false
}

export const useHymnStore = create<HymnState>()((set, get) => ({
  directories: [],
  hymns: [],
  searchQuery: '',
  filteredHymns: [],
  selectedHymn: null,
  hymnSlides: [],
  currentSlideIndex: 0,
  isLoading: false,
  isParsing: false,

  loadDirectories: async () => {
    try {
      const dirs = await window.electronAPI.hymn.getDirectories()
      set({ directories: dirs })
    } catch (e) {
      console.error('Failed to load directories:', e)
    }
  },

  addDirectory: async () => {
    const dirPath = await window.electronAPI.file.selectDirectory()
    if (!dirPath) return

    set({ isLoading: true })
    try {
      await window.electronAPI.hymn.addDirectory(dirPath)
      const dirs = await window.electronAPI.hymn.getDirectories()
      const hymns = await window.electronAPI.hymn.getHymns()
      set({ directories: dirs, hymns, filteredHymns: hymns, isLoading: false })
    } catch (e) {
      console.error('Failed to add directory:', e)
      set({ isLoading: false })
    }
  },

  removeDirectory: async (path) => {
    try {
      await window.electronAPI.hymn.removeDirectory(path)
      const dirs = await window.electronAPI.hymn.getDirectories()
      const hymns = await window.electronAPI.hymn.getHymns()
      set({ directories: dirs, hymns, filteredHymns: hymns })
    } catch (e) {
      console.error('Failed to remove directory:', e)
    }
  },

  loadHymns: async () => {
    set({ isLoading: true })
    try {
      const hymns = await window.electronAPI.hymn.getHymns()
      set({ hymns, filteredHymns: hymns, isLoading: false })
    } catch (e) {
      console.error('Failed to load hymns:', e)
      set({ isLoading: false })
    }
  },

  searchHymns: (query) => {
    set({ searchQuery: query })
    const { hymns } = get()

    if (!query.trim()) {
      set({ filteredHymns: hymns })
      return
    }

    // Number search
    const numQuery = parseInt(query)
    if (!isNaN(numQuery)) {
      set({
        filteredHymns: hymns.filter(
          (h) => h.number === numQuery || h.number?.toString().startsWith(query)
        )
      })
      return
    }

    // Text search
    set({
      filteredHymns: hymns.filter(
        (h) => matchesKorean(h.title, query) || h.filePath.toLowerCase().includes(query.toLowerCase())
      )
    })
  },

  selectHymn: async (hymn) => {
    set({ selectedHymn: hymn, isParsing: true, hymnSlides: [], currentSlideIndex: 0 })
    try {
      const slides = await window.electronAPI.hymn.parseHymn(hymn.filePath)
      set({ hymnSlides: slides, isParsing: false })
    } catch (e) {
      console.error('Failed to parse hymn:', e)
      set({ isParsing: false })
    }
  },

  setCurrentSlide: (index) => set({ currentSlideIndex: index })
}))
