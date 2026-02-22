import { useHymnStore } from '@/stores/hymnStore'
import { Search } from 'lucide-react'

export function HymnSearch() {
  const { searchQuery, searchHymns } = useHymnStore()

  return (
    <div className="p-2 border-b border-[var(--border)]">
      <div className="flex items-center gap-1 bg-[var(--bg-tertiary)] rounded px-2">
        <Search size={14} className="text-[var(--text-secondary)]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => searchHymns(e.target.value)}
          placeholder="찬송가 번호 또는 제목 검색"
          className="flex-1 bg-transparent py-1.5 text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
        />
      </div>
    </div>
  )
}
