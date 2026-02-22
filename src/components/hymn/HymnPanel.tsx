import { useEffect } from 'react'
import { useHymnStore } from '@/stores/hymnStore'
import { HymnSearch } from './HymnSearch'
import { HymnSlideViewer } from './HymnSlideViewer'
import { FolderPlus, FolderMinus, Loader2 } from 'lucide-react'

export function HymnPanel() {
  const {
    directories, hymns, filteredHymns, selectedHymn,
    isLoading, loadDirectories, loadHymns, addDirectory, removeDirectory,
    selectHymn
  } = useHymnStore()

  useEffect(() => {
    loadDirectories()
    loadHymns()
  }, [])

  return (
    <div className="flex flex-col h-full">
      {/* Directory Management */}
      <div className="p-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-medium flex-1">찬송가 폴더</span>
          <button
            onClick={addDirectory}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
          >
            <FolderPlus size={12} /> 폴더 추가
          </button>
        </div>
        {directories.length > 0 && (
          <div className="space-y-1 max-h-20 overflow-y-auto">
            {directories.map((dir) => (
              <div
                key={dir}
                className="flex items-center gap-1 text-xs bg-[var(--bg-tertiary)] rounded px-2 py-1"
              >
                <span className="flex-1 truncate" title={dir}>{dir}</span>
                <button
                  onClick={() => removeDirectory(dir)}
                  className="p-0.5 rounded hover:bg-[var(--danger)] hover:text-white transition-colors"
                >
                  <FolderMinus size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search */}
      <HymnSearch />

      {/* Hymn List + Viewer */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Hymn List */}
        <div className="w-64 border-r border-[var(--border)] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 size={20} className="animate-spin text-[var(--accent)]" />
            </div>
          ) : filteredHymns.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-xs text-[var(--text-secondary)]">
              {hymns.length === 0
                ? '폴더를 추가하여 찬송가를 불러오세요'
                : '검색 결과가 없습니다'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filteredHymns.map((hymn) => (
                <button
                  key={hymn.id}
                  onClick={() => selectHymn(hymn)}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors hover:bg-[var(--bg-tertiary)] ${
                    selectedHymn?.id === hymn.id ? 'bg-[var(--accent)]/20 border-l-2 border-l-[var(--accent)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {hymn.number && (
                      <span className="text-xs font-mono text-[var(--accent)] min-w-[2rem]">
                        {hymn.number}
                      </span>
                    )}
                    <span className="truncate">{hymn.title}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Slide Viewer */}
        <div className="flex-1 overflow-hidden">
          <HymnSlideViewer />
        </div>
      </div>
    </div>
  )
}
