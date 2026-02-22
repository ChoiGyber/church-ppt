import { create } from 'zustand'
import type { BibleBook, BibleVerse, BibleVersion, BibleProjectionSettings } from '@/types'

interface BibleState {
  version: BibleVersion
  books: BibleBook[]
  selectedBook: BibleBook | null
  selectedChapter: number
  verses: BibleVerse[]
  searchQuery: string
  searchResults: BibleVerse[]
  selectedVerses: BibleVerse[]
  isLoading: boolean
  // Projection settings
  projectionSettings: BibleProjectionSettings

  setVersion: (version: BibleVersion) => void
  loadBooks: () => Promise<void>
  selectBook: (book: BibleBook) => void
  selectChapter: (chapter: number) => void
  loadVerses: () => Promise<void>
  search: (query: string) => Promise<void>
  toggleVerseSelection: (verse: BibleVerse) => void
  clearSelection: () => void
  selectVerseRange: (start: number, end: number) => void
  setProjectionSettings: (settings: Partial<BibleProjectionSettings>) => void
  setBackground: (type: 'none' | 'image' | 'video', value: string) => void
  loadSavedSettings: () => Promise<void>
}

export const useBibleStore = create<BibleState>()((set, get) => ({
  version: 'kjv',
  books: [],
  selectedBook: null,
  selectedChapter: 1,
  verses: [],
  searchQuery: '',
  searchResults: [],
  selectedVerses: [],
  isLoading: false,
  projectionSettings: {
    backgroundType: 'none' as const,
    backgroundValue: '',
    fontSize: 40,
    fontColor: '#FFFFFF'
  },

  setVersion: (version) => {
    // 버전 전환 시 전체 상태 초기화 후 다시 로드
    set({
      version,
      selectedBook: null,
      selectedChapter: 1,
      verses: [],
      searchResults: [],
      selectedVerses: [],
      searchQuery: ''
    })
    get().loadBooks()
    window.electronAPI?.settings.set('bible.version', version)
  },

  loadBooks: async () => {
    const { version } = get()
    try {
      const books = await window.electronAPI.bible.getBooks(version)
      set({ books })
    } catch (e) {
      console.error('Failed to load books:', e)
    }
  },

  selectBook: (book) => {
    set({ selectedBook: book, selectedChapter: 1, verses: [], selectedVerses: [] })
  },

  selectChapter: (chapter) => {
    set({ selectedChapter: chapter, selectedVerses: [] })
    get().loadVerses()
  },

  loadVerses: async () => {
    const { version, selectedBook, selectedChapter } = get()
    if (!selectedBook) return
    set({ isLoading: true })
    try {
      const verses = await window.electronAPI.bible.getVerses(
        version,
        selectedBook.id,
        selectedChapter
      )
      set({ verses, isLoading: false })
    } catch (e) {
      console.error('Failed to load verses:', e)
      set({ isLoading: false })
    }
  },

  search: async (query) => {
    set({ searchQuery: query })
    if (!query.trim()) {
      set({ searchResults: [] })
      return
    }
    const { version } = get()
    set({ isLoading: true })
    try {
      const results = await window.electronAPI.bible.search(version, query)
      set({ searchResults: results, isLoading: false })
    } catch (e) {
      console.error('Failed to search:', e)
      set({ isLoading: false })
    }
  },

  toggleVerseSelection: (verse) =>
    set((state) => {
      const exists = state.selectedVerses.find(
        (v) => v.book === verse.book && v.chapter === verse.chapter && v.verse === verse.verse
      )
      if (exists) {
        return {
          selectedVerses: state.selectedVerses.filter(
            (v) => !(v.book === verse.book && v.chapter === verse.chapter && v.verse === verse.verse)
          )
        }
      }
      return { selectedVerses: [...state.selectedVerses, verse] }
    }),

  clearSelection: () => set({ selectedVerses: [] }),

  selectVerseRange: (start, end) => {
    const { verses } = get()
    const selected = verses.filter((v) => v.verse >= start && v.verse <= end)
    set({ selectedVerses: selected })
  },

  setProjectionSettings: (settings) => {
    set((state) => ({
      projectionSettings: { ...state.projectionSettings, ...settings }
    }))
    // Persist to DB
    const updated = get().projectionSettings
    window.electronAPI?.settings.set('bible.projectionSettings', JSON.stringify(updated))
  },

  setBackground: (type, value) => {
    set((state) => ({
      projectionSettings: { ...state.projectionSettings, backgroundType: type, backgroundValue: value }
    }))
    const updated = get().projectionSettings
    window.electronAPI?.settings.set('bible.projectionSettings', JSON.stringify(updated))
  },

  loadSavedSettings: async () => {
    try {
      const savedVersion = await window.electronAPI.settings.get('bible.version')
      if (savedVersion && (savedVersion === 'krv' || savedVersion === 'kjv' || savedVersion === 'baruen')) {
        set({ version: savedVersion as BibleVersion })
      }

      const savedProjection = await window.electronAPI.settings.get('bible.projectionSettings')
      if (savedProjection) {
        const parsed = JSON.parse(savedProjection) as BibleProjectionSettings
        set({ projectionSettings: parsed })
      }
    } catch (e) {
      console.error('Failed to load saved settings:', e)
    }
  }
}))
