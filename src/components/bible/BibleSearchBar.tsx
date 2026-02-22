import { useState, useCallback } from 'react'
import { useBibleStore } from '@/stores/bibleStore'
import { Search, BookOpen } from 'lucide-react'

interface BibleSearchBarProps {
  onSearchMode: () => void
  onBrowseMode: () => void
  isSearchMode: boolean
}

export function BibleSearchBar({ onSearchMode, onBrowseMode, isSearchMode }: BibleSearchBarProps) {
  const [query, setQuery] = useState('')
  const { search } = useBibleStore()

  const handleSearch = useCallback(() => {
    if (query.trim()) {
      search(query.trim())
      onSearchMode()
    }
  }, [query, search, onSearchMode])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="flex items-center gap-2 p-2 border-b border-[var(--border)]">
      <div className="flex-1 flex items-center gap-1 bg-[var(--bg-tertiary)] rounded px-2">
        <Search size={14} className="text-[var(--text-secondary)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="검색 (예: 창세기 1:1, 사랑)"
          className="flex-1 bg-transparent py-1.5 text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
        />
      </div>
      <button
        onClick={handleSearch}
        className="px-3 py-1.5 text-sm rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
      >
        검색
      </button>
      {isSearchMode && (
        <button
          onClick={onBrowseMode}
          className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
          title="성경 찾아보기"
        >
          <BookOpen size={16} />
        </button>
      )}
    </div>
  )
}
