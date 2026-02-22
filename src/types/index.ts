// ===== Bible Types =====
export interface BibleBook {
  id: number
  name: string
  shortName: string
  testament: 'old' | 'new'
  chapters: number
}

export interface BibleVerse {
  book: number
  chapter: number
  verse: number
  text: string
  bookName: string
}

export type BibleVersion = 'krv' | 'kjv' | 'baruen'
// krv = 개역개정, kjv = 개역한글, baruen = 바른성경

export interface BibleSearchResult {
  version: BibleVersion
  verses: BibleVerse[]
}

// ===== Slide Types =====
export type SlideElementType = 'text' | 'image' | 'shape'

export interface SlideElement {
  id: string
  type: SlideElementType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  // Text properties
  text?: string
  fontSize?: number
  fontFamily?: string
  fontStyle?: string
  fill?: string
  align?: 'left' | 'center' | 'right'
  strokeColor?: string
  strokeWidth?: number
  // Image properties
  src?: string
  // Shape properties
  shapeType?: 'rect' | 'circle' | 'triangle'
  shapeFill?: string
  shapeStroke?: string
  shapeStrokeWidth?: number
  opacity?: number
}

export interface Slide {
  id: string
  elements: SlideElement[]
  background: SlideBackground
}

export interface SlideBackground {
  type: 'color' | 'image' | 'video'
  value: string // color hex, image data url, or video path
}

// ===== Hymn Types =====
export interface HymnFile {
  id: number
  number: number | null
  title: string
  filePath: string
  directory: string
  slideCount: number
}

export interface HymnSlide {
  index: number
  texts: string[]
  backgroundImage?: string // base64 data url
  backgroundColor?: string // hex color (e.g. '#FFFFFF')
  elements: ParsedPptxElement[]
  slideWidth: number // actual slide width in px (e.g. 960)
  slideHeight: number // actual slide height in px (e.g. 540)
}

export interface ParsedPptxElement {
  type: 'text' | 'image' | 'shape'
  x: number
  y: number
  width: number
  height: number
  text?: string
  fontSize?: number
  fontFamily?: string
  color?: string
  bold?: boolean
  italic?: boolean
  align?: string
  src?: string // base64 for images
}

// ===== Bible Projection Settings =====
export interface BibleProjectionSettings {
  backgroundType: 'none' | 'image' | 'video'
  backgroundValue: string // data url for image, file path for video
  fontSize: number // px for projection (default 40)
  fontColor: string // hex color (default #FFFFFF)
}

// ===== Projection Types =====
export type ProjectionContentType = 'bible' | 'slide' | 'hymn' | 'clear'

export interface ProjectionContent {
  type: ProjectionContentType
  // Bible
  bibleVerses?: BibleVerse[]
  bibleVersion?: string
  bibleSettings?: BibleProjectionSettings
  // Slide
  slide?: Slide
  // Hymn
  hymnSlide?: HymnSlide
  // Video background
  videoSrc?: string
}

// ===== Display Types =====
export interface DisplayInfo {
  id: number
  label: string
  bounds: { x: number; y: number; width: number; height: number }
  isPrimary: boolean
}

// ===== Media Types =====
export interface MediaDeviceOption {
  deviceId: string
  label: string
  kind: 'videoinput' | 'audioinput' | 'audiooutput'
}

export type RecordingQuality = '720p' | '1080p' | '4k'

export interface RecordingQualityConfig {
  label: string
  width: number
  height: number
  videoBitrate: number
  audioBitrate: number
}

export type RecordingMode = 'projection' | 'composite'

export type RecordingState = 'idle' | 'recording' | 'paused'

export interface RecordingSettings {
  mode: RecordingMode
  quality: RecordingQuality
  savePath: string
  includeAudio: boolean
  videoBitrate: number  // bps (custom override)
  audioBitrate: number  // bps (custom override)
}

export interface AudioLevelData {
  peak: number
  rms: number
  clipping: boolean
}

// ===== IPC API Types =====
export interface ElectronAPI {
  bible: {
    getBooks: (version: BibleVersion) => Promise<BibleBook[]>
    getVerses: (version: BibleVersion, book: number, chapter: number) => Promise<BibleVerse[]>
    search: (version: BibleVersion, query: string) => Promise<BibleVerse[]>
    getChapterCount: (version: BibleVersion, book: number) => Promise<number>
    getVerseCount: (version: BibleVersion, book: number, chapter: number) => Promise<number>
    importTextFile: (version: BibleVersion) => Promise<{ success: boolean; count: number }>
    getVerseTotal: (version: BibleVersion) => Promise<number>
  }
  hymn: {
    scanDirectory: (dirPath: string) => Promise<HymnFile[]>
    getHymns: () => Promise<HymnFile[]>
    parseHymn: (filePath: string) => Promise<HymnSlide[]>
    addDirectory: (dirPath: string) => Promise<void>
    removeDirectory: (dirPath: string) => Promise<void>
    getDirectories: () => Promise<string[]>
  }
  file: {
    selectDirectory: () => Promise<string | null>
    selectFile: (filters: { name: string; extensions: string[] }[]) => Promise<string | null>
    selectImageFile: () => Promise<string | null>
    selectVideoFile: () => Promise<string | null>
    readFileAsDataUrl: (filePath: string) => Promise<string>
    saveSlides: (jsonData: string) => Promise<string | null>
    loadSlides: () => Promise<string | null>
  }
  display: {
    getDisplays: () => Promise<DisplayInfo[]>
    setProjectionDisplay: (displayId: number) => Promise<void>
    sendToProjection: (content: ProjectionContent) => Promise<void>
    toggleProjection: (show: boolean) => Promise<void>
    sendMediaDeviceToProjection: (deviceId: string | null) => Promise<void>
  }
  recording: {
    selectSavePath: () => Promise<string | null>
    getDefaultPath: () => Promise<string>
    saveBlob: (arrayBuffer: ArrayBuffer, filePath: string) => Promise<void>
    getProjectionSourceId: () => Promise<string | null>
  }
  settings: {
    get: (key: string) => Promise<string | null>
    set: (key: string, value: string) => Promise<void>
    getAll: () => Promise<Record<string, string>>
    delete: (key: string) => Promise<void>
  }
  onProjectionContent: (callback: (content: ProjectionContent) => void) => void
  onProjectionMediaDevice: (callback: (deviceId: string | null) => void) => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
