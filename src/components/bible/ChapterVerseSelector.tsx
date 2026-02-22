interface ChapterVerseSelectorProps {
  count: number
  label: string
  onSelect: (num: number) => void
}

export function ChapterVerseSelector({ count, label, onSelect }: ChapterVerseSelectorProps) {
  return (
    <div className="grid grid-cols-10 gap-1 p-2 overflow-y-auto">
      {Array.from({ length: count }, (_, i) => i + 1).map((num) => (
        <button
          key={num}
          onClick={() => onSelect(num)}
          className="px-1 py-2 text-sm rounded hover:bg-[var(--accent)] hover:text-white transition-colors bg-[var(--bg-tertiary)]"
        >
          {num}{label}
        </button>
      ))}
    </div>
  )
}
