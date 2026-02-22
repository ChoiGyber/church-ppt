import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { v4 as uuidv4 } from 'uuid'
import type { Slide, SlideElement, SlideBackground } from '@/types'

interface SlideState {
  slides: Slide[]
  currentSlideIndex: number
  selectedElementId: string | null

  // Actions
  addSlide: () => void
  removeSlide: (index: number) => void
  setCurrentSlide: (index: number) => void
  duplicateSlide: (index: number) => void

  addElement: (element: Omit<SlideElement, 'id'>) => void
  updateElement: (id: string, updates: Partial<SlideElement>) => void
  removeElement: (id: string) => void
  selectElement: (id: string | null) => void

  setBackground: (bg: SlideBackground) => void
  getCurrentSlide: () => Slide | null

  moveSlide: (from: number, to: number) => void
  saveSlides: () => Promise<string | null>
  loadSlides: () => Promise<boolean>
}

function createDefaultSlide(): Slide {
  return {
    id: uuidv4(),
    elements: [],
    background: { type: 'color', value: '#000000' }
  }
}

export const useSlideStore = create<SlideState>()(
  immer((set, get) => ({
    slides: [createDefaultSlide()],
    currentSlideIndex: 0,
    selectedElementId: null,

    addSlide: () =>
      set((state) => {
        state.slides.push(createDefaultSlide())
        state.currentSlideIndex = state.slides.length - 1
        state.selectedElementId = null
      }),

    removeSlide: (index) =>
      set((state) => {
        if (state.slides.length <= 1) return
        state.slides.splice(index, 1)
        if (state.currentSlideIndex >= state.slides.length) {
          state.currentSlideIndex = state.slides.length - 1
        }
        state.selectedElementId = null
      }),

    setCurrentSlide: (index) =>
      set((state) => {
        state.currentSlideIndex = index
        state.selectedElementId = null
      }),

    duplicateSlide: (index) =>
      set((state) => {
        const source = state.slides[index]
        const newSlide: Slide = {
          id: uuidv4(),
          elements: source.elements.map((el) => ({ ...el, id: uuidv4() })),
          background: { ...source.background }
        }
        state.slides.splice(index + 1, 0, newSlide)
        state.currentSlideIndex = index + 1
      }),

    addElement: (element) =>
      set((state) => {
        const id = uuidv4()
        const slide = state.slides[state.currentSlideIndex]
        if (slide) {
          slide.elements.push({ ...element, id })
          state.selectedElementId = id
        }
      }),

    updateElement: (id, updates) =>
      set((state) => {
        const slide = state.slides[state.currentSlideIndex]
        if (slide) {
          const el = slide.elements.find((e) => e.id === id)
          if (el) {
            Object.assign(el, updates)
          }
        }
      }),

    removeElement: (id) =>
      set((state) => {
        const slide = state.slides[state.currentSlideIndex]
        if (slide) {
          slide.elements = slide.elements.filter((e) => e.id !== id)
          if (state.selectedElementId === id) {
            state.selectedElementId = null
          }
        }
      }),

    selectElement: (id) =>
      set((state) => {
        state.selectedElementId = id
      }),

    setBackground: (bg) =>
      set((state) => {
        const slide = state.slides[state.currentSlideIndex]
        if (slide) {
          slide.background = bg
        }
      }),

    getCurrentSlide: () => {
      const state = get()
      return state.slides[state.currentSlideIndex] || null
    },

    moveSlide: (from, to) =>
      set((state) => {
        const [slide] = state.slides.splice(from, 1)
        state.slides.splice(to, 0, slide)
        state.currentSlideIndex = to
      }),

    saveSlides: async () => {
      const { slides } = get()
      const json = JSON.stringify(slides, null, 2)
      return await window.electronAPI.file.saveSlides(json)
    },

    loadSlides: async () => {
      const json = await window.electronAPI.file.loadSlides()
      if (!json) return false
      try {
        const slides = JSON.parse(json) as Slide[]
        if (!Array.isArray(slides) || slides.length === 0) return false
        set((state) => {
          state.slides = slides
          state.currentSlideIndex = 0
          state.selectedElementId = null
        })
        return true
      } catch {
        return false
      }
    }
  }))
)
