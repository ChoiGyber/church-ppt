import { useEffect, useState } from 'react'
import { useBibleStore } from '@/stores/bibleStore'
import { useProjectionStore } from '@/stores/projectionStore'
import { BookSelector } from './BookSelector'
import { ChapterVerseSelector } from './ChapterVerseSelector'
import { BibleSearchBar } from './BibleSearchBar'
import { VerseResultList } from './VerseResultList'
import { BibleProjectionSettingsPanel } from './BibleProjectionSettings'
import { Monitor, Settings, Upload } from 'lucide-react'
import type { BibleVersion } from '@/types'

type ViewMode = 'books' | 'chapters' | 'verses' | 'search'

export function BiblePanel() {
  const {
    version, setVersion, books, loadBooks,
    selectedBook, selectBook, selectedChapter, selectChapter,
    verses, searchResults, selectedVerses, clearSelection,
    projectionSettings
  } = useBibleStore()
  const { sendQueueToProjection } = useProjectionStore()
  const [viewMode, setViewMode] = useState<ViewMode>('books')
  const [showSettings, setShowSettings] = useState(false)
  const [verseTotal, setVerseTotal] = useState(0)
  const [importMsg, setImportMsg] = useState('')

  useEffect(() => {
    loadBooks()
    loadVerseTotal()
  }, [])

  useEffect(() => {
    loadVerseTotal()
  }, [version])

  const loadVerseTotal = async () => {
    const total = await window.electronAPI.bible.getVerseTotal(version)
    setVerseTotal(total)
  }

  const handleImportBible = async () => {
    setImportMsg('가져오는 중...')
    const result = await window.electronAPI.bible.importTextFile(version)
    if (result.success) {
      setImportMsg(`${result.count}절 가져오기 완료!`)
      loadVerseTotal()
      loadBooks()
    } else {
      setImportMsg('가져오기 실패')
    }
    setTimeout(() => setImportMsg(''), 3000)
  }

  const handleVersionChange = (newVersion: BibleVersion) => {
    setVersion(newVersion)
    setViewMode('books')
  }

  const handleBookSelect = (book: typeof books[0]) => {
    selectBook(book)
    setViewMode('chapters')
  }

  const handleChapterSelect = (chapter: number) => {
    selectChapter(chapter)
    setViewMode('verses')
  }

  const handleSearchMode = () => {
    setViewMode('search')
  }

  const handleBack = () => {
    if (viewMode === 'verses') setViewMode('chapters')
    else if (viewMode === 'chapters') setViewMode('books')
    else if (viewMode === 'search') setViewMode('books')
  }

  const handleSendToProjection = () => {
    if (selectedVerses.length === 0) return
    const versionLabel = version === 'krv' ? '개역개정' : version === 'baruen' ? '바른성경' : '개역한글'
    const videoSrc = projectionSettings.backgroundType === 'video' ? projectionSettings.backgroundValue : undefined
    // Each verse becomes a separate queue item for navigation
    const items = selectedVerses.map((v) => ({
      type: 'bible' as const,
      bibleVerses: [v],
      bibleVersion: versionLabel,
      bibleSettings: projectionSettings,
      videoSrc
    }))
    sendQueueToProjection(items)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-[var(--border)]">
        {viewMode !== 'books' && (
          <button
            onClick={handleBack}
            className="px-2 py-1 text-sm rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
          >
            ← 뒤로
          </button>
        )}
        <select
          value={version}
          onChange={(e) => handleVersionChange(e.target.value as BibleVersion)}
          className="px-2 py-1 text-sm rounded bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border)]"
        >
          <option value="kjv">개역한글</option>
          <option value="krv">개역개정</option>
          <option value="baruen">바른성경</option>
        </select>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`p-1.5 rounded transition-colors ${showSettings ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-tertiary)] hover:bg-[var(--border)]'}`}
          title="송출 설정"
        >
          <Settings size={14} />
        </button>
        <button
          onClick={handleImportBible}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--border)] transition-colors"
          title="성경 텍스트 파일 가져오기"
        >
          <Upload size={12} />
          가져오기
        </button>
        {importMsg && (
          <span className="text-xs text-[var(--success)]">{importMsg}</span>
        )}
        <span className="text-[10px] text-[var(--text-secondary)]">
          {verseTotal > 0 ? `${verseTotal}절` : '데이터 없음'}
        </span>
        {selectedBook && viewMode !== 'books' && viewMode !== 'search' && (
          <span className="text-sm text-[var(--text-secondary)]">
            {selectedBook.name} {viewMode === 'verses' ? `${selectedChapter}장` : ''}
          </span>
        )}
        {viewMode === 'search' && (
          <span className="text-sm text-[var(--text-secondary)]">
            검색 결과 {searchResults.length}건
          </span>
        )}
      </div>

      {/* Projection Settings */}
      {showSettings && <BibleProjectionSettingsPanel />}

      {/* Search Bar */}
      <BibleSearchBar onSearchMode={handleSearchMode} onBrowseMode={() => setViewMode('books')} isSearchMode={viewMode === 'search'} />

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'books' && (
          <BookSelector books={books} onSelect={handleBookSelect} />
        )}
        {viewMode === 'chapters' && selectedBook && (
          <ChapterVerseSelector
            count={selectedBook.chapters}
            label="장"
            onSelect={handleChapterSelect}
          />
        )}
        {viewMode === 'verses' && (
          <VerseResultList verses={verses} source="browse" />
        )}
        {viewMode === 'search' && (
          <VerseResultList verses={searchResults} source="search" />
        )}
      </div>

      {/* Send to projection */}
      {selectedVerses.length > 0 && (
        <div className="flex items-center gap-2 p-3 border-t border-[var(--border)] bg-[var(--bg-secondary)]">
          <span className="text-sm flex-1">
            {selectedVerses.length}절 선택됨
          </span>
          <button
            onClick={clearSelection}
            className="px-3 py-1.5 text-sm rounded bg-[var(--bg-tertiary)] hover:bg-[var(--border)] transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSendToProjection}
            className="flex items-center gap-1 px-3 py-1.5 text-sm rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors text-white"
          >
            <Monitor size={14} />
            송출
          </button>
        </div>
      )}
    </div>
  )
}
