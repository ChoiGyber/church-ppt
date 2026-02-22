import { useBibleStore } from '@/stores/bibleStore'
import { useProjectionStore } from '@/stores/projectionStore'
import { Monitor } from 'lucide-react'
import type { BibleVerse } from '@/types'

interface VerseResultListProps {
  verses: BibleVerse[]
  source: 'browse' | 'search'
}

export function VerseResultList({ verses, source }: VerseResultListProps) {
  const { version, selectedVerses, toggleVerseSelection, projectionSettings } = useBibleStore()
  const { sendQueueToProjection } = useProjectionStore()

  const isSelected = (verse: BibleVerse) =>
    selectedVerses.some(
      (v) => v.book === verse.book && v.chapter === verse.chapter && v.verse === verse.verse
    )

  const handleSendVerse = (verse: BibleVerse, e: React.MouseEvent) => {
    e.stopPropagation()
    const versionLabel = version === 'krv' ? '개역개정' : version === 'baruen' ? '바른성경' : '개역한글'
    const videoSrc = projectionSettings.backgroundType === 'video' ? projectionSettings.backgroundValue : undefined
    // Build queue from all verses in current list, starting from clicked verse
    const clickedIndex = verses.findIndex(
      (v) => v.book === verse.book && v.chapter === verse.chapter && v.verse === verse.verse
    )
    const startIndex = clickedIndex >= 0 ? clickedIndex : 0
    const orderedVerses = [...verses.slice(startIndex), ...verses.slice(0, startIndex)]
    const items = orderedVerses.map((v) => ({
      type: 'bible' as const,
      bibleVerses: [v],
      bibleVersion: versionLabel,
      bibleSettings: projectionSettings,
      videoSrc
    }))
    sendQueueToProjection(items)
  }

  if (verses.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-[var(--text-secondary)] text-sm">
        {source === 'search' ? '검색 결과가 없습니다' : '구절을 선택해주세요'}
      </div>
    )
  }

  return (
    <div className="divide-y divide-[var(--border)]">
      {verses.map((verse) => (
        <div
          key={`${verse.book}-${verse.chapter}-${verse.verse}`}
          className={`flex items-start gap-2 px-3 py-2 text-sm transition-colors hover:bg-[var(--bg-tertiary)] cursor-pointer ${
            isSelected(verse) ? 'bg-[var(--accent)]/20 border-l-2 border-l-[var(--accent)]' : ''
          }`}
          onClick={() => toggleVerseSelection(verse)}
        >
          <div className="flex-1 min-w-0">
            <span className="font-medium text-[var(--accent)] mr-2">
              {source === 'search'
                ? `${verse.bookName} ${verse.chapter}:${verse.verse}`
                : `${verse.verse}절`}
            </span>
            <span className="text-[var(--text-primary)]">{verse.text}</span>
          </div>
          <button
            onClick={(e) => handleSendVerse(verse, e)}
            className="flex-shrink-0 flex items-center gap-1 px-2 py-1 text-xs rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors opacity-70 hover:opacity-100"
            title="이 구절 송출"
          >
            <Monitor size={12} />
            송출
          </button>
        </div>
      ))}
    </div>
  )
}
