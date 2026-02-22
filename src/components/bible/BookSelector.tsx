import { useState } from 'react'
import type { BibleBook } from '@/types'

interface BookSelectorProps {
  books: BibleBook[]
  onSelect: (book: BibleBook) => void
}

export function BookSelector({ books, onSelect }: BookSelectorProps) {
  const [tab, setTab] = useState<'old' | 'new'>('old')

  const filtered = books.filter((b) => b.testament === tab)

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex border-b border-[var(--border)]">
        <button
          onClick={() => setTab('old')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            tab === 'old'
              ? 'text-[var(--accent)] border-b-2 border-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          구약 (39)
        </button>
        <button
          onClick={() => setTab('new')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            tab === 'new'
              ? 'text-[var(--accent)] border-b-2 border-[var(--accent)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          신약 (27)
        </button>
      </div>

      {/* Book Grid */}
      <div className="grid grid-cols-5 gap-1 p-2 overflow-y-auto">
        {filtered.map((book) => (
          <button
            key={book.id}
            onClick={() => onSelect(book)}
            className="px-1 py-2 text-xs rounded hover:bg-[var(--accent)] hover:text-white transition-colors bg-[var(--bg-tertiary)] truncate"
            title={book.name}
          >
            {book.shortName}
          </button>
        ))}
      </div>
    </div>
  )
}
