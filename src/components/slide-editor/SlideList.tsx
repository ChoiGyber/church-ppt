import { useSlideStore } from '@/stores/slideStore'
import { Plus, Copy, Trash2 } from 'lucide-react'

export function SlideList() {
  const {
    slides, currentSlideIndex, setCurrentSlide,
    addSlide, duplicateSlide, removeSlide
  } = useSlideStore()

  return (
    <div className="flex flex-col h-full border-r border-[var(--border)] bg-[var(--bg-secondary)]" style={{ width: 160 }}>
      <div className="flex items-center justify-between p-2 border-b border-[var(--border)]">
        <span className="text-xs font-medium">슬라이드</span>
        <button
          onClick={addSlide}
          className="p-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
          title="슬라이드 추가"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-1 space-y-1">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            onClick={() => setCurrentSlide(index)}
            className={`group relative cursor-pointer rounded border transition-colors ${
              index === currentSlideIndex
                ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                : 'border-[var(--border)] hover:border-[var(--text-secondary)]'
            }`}
          >
            {/* Thumbnail placeholder */}
            <div
              className="aspect-video rounded-sm overflow-hidden flex items-center justify-center text-xs"
              style={{
                background: slide.background.type === 'color' ? slide.background.value : '#000'
              }}
            >
              {slide.elements.length === 0 ? (
                <span className="text-[var(--text-secondary)]">{index + 1}</span>
              ) : (
                <span className="text-white text-[8px] p-1 truncate">
                  {slide.elements.find((e) => e.type === 'text')?.text?.substring(0, 20) || `#${index + 1}`}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="absolute top-0.5 right-0.5 hidden group-hover:flex gap-0.5">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  duplicateSlide(index)
                }}
                className="p-0.5 rounded bg-[var(--bg-secondary)]/80 hover:bg-[var(--bg-tertiary)]"
                title="복제"
              >
                <Copy size={10} />
              </button>
              {slides.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    removeSlide(index)
                  }}
                  className="p-0.5 rounded bg-[var(--bg-secondary)]/80 hover:bg-[var(--danger)] hover:text-white"
                  title="삭제"
                >
                  <Trash2 size={10} />
                </button>
              )}
            </div>

            {/* Index */}
            <div className="absolute bottom-0.5 left-1 text-[9px] text-[var(--text-secondary)]">
              {index + 1}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
