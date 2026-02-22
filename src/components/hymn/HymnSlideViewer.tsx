import { useCallback } from 'react'
import { useHymnStore } from '@/stores/hymnStore'
import { useProjectionStore } from '@/stores/projectionStore'
import { ChevronLeft, ChevronRight, Monitor, Loader2 } from 'lucide-react'

export function HymnSlideViewer() {
  const { selectedHymn, hymnSlides, currentSlideIndex, setCurrentSlide, isParsing } = useHymnStore()
  const { sendQueueToProjection } = useProjectionStore()

  const handlePrev = useCallback(() => {
    const idx = useHymnStore.getState().currentSlideIndex
    if (idx > 0) setCurrentSlide(idx - 1)
  }, [setCurrentSlide])

  const handleNext = useCallback(() => {
    const { currentSlideIndex: idx, hymnSlides: slides } = useHymnStore.getState()
    if (idx < slides.length - 1) setCurrentSlide(idx + 1)
  }, [setCurrentSlide])

  if (!selectedHymn) {
    return (
      <div className="flex items-center justify-center h-full text-sm text-[var(--text-secondary)]">
        찬송가를 선택하세요
      </div>
    )
  }

  if (isParsing) {
    return (
      <div className="flex items-center justify-center h-full gap-2">
        <Loader2 size={20} className="animate-spin text-[var(--accent)]" />
        <span className="text-sm text-[var(--text-secondary)]">불러오는 중...</span>
      </div>
    )
  }

  const currentSlide = hymnSlides[currentSlideIndex]
  const sldW = currentSlide?.slideWidth || 960
  const sldH = currentSlide?.slideHeight || 540
  const previewScale = Math.min(640 / sldW, 360 / sldH)

  const handleSendToProjection = () => {
    if (hymnSlides.length === 0) return
    const items = hymnSlides.map((slide) => ({
      type: 'hymn' as const,
      hymnSlide: slide
    }))
    const reordered = [...items.slice(currentSlideIndex), ...items.slice(0, currentSlideIndex)]
    sendQueueToProjection(reordered)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Title */}
      <div className="p-2 border-b border-[var(--border)] text-sm font-medium">
        {selectedHymn.number ? `${selectedHymn.number}장 ` : ''}
        {selectedHymn.title}
      </div>

      {/* Slide Preview with side arrows */}
      <div className="flex-1 flex items-center justify-center gap-2 p-4 bg-[var(--bg-primary)]">
        {/* Left Arrow */}
        <button
          onClick={handlePrev}
          disabled={currentSlideIndex === 0 || !currentSlide}
          className="flex-shrink-0 w-10 h-20 flex items-center justify-center rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] disabled:opacity-20 disabled:hover:bg-[var(--bg-tertiary)] transition-colors"
        >
          <ChevronLeft size={28} />
        </button>

        {currentSlide ? (
          <div
            className="relative rounded overflow-hidden"
            style={{
              width: sldW * previewScale,
              height: sldH * previewScale
            }}
          >
            {/* Native resolution layer, scaled down via CSS transform */}
            <div
              style={{
                width: sldW,
                height: sldH,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
                position: 'absolute',
                top: 0,
                left: 0,
                backgroundColor: currentSlide.backgroundImage
                  ? '#000'
                  : currentSlide.backgroundColor || '#FFFFFF'
              }}
            >
              {/* Background */}
              {currentSlide.backgroundImage && (
                <img
                  src={currentSlide.backgroundImage}
                  className="absolute inset-0 w-full h-full object-cover"
                  alt=""
                />
              )}
              {/* Elements overlay */}
              <div className="absolute inset-0">
                {currentSlide.elements.map((el, i) => {
                  if (el.type === 'image' && el.src) {
                    return (
                      <img
                        key={i}
                        src={el.src}
                        className="absolute"
                        style={{
                          left: el.x || 0,
                          top: el.y || 0,
                          width: el.width || 200,
                          height: el.height || 200,
                          objectFit: 'contain'
                        }}
                        alt=""
                      />
                    )
                  }
                  if (el.type === 'text' && el.text) {
                    return (
                      <div
                        key={i}
                        className="absolute whitespace-pre-wrap"
                        style={{
                          left: el.x || 0,
                          top: el.y || 0,
                          width: el.width || 400,
                          fontSize: el.fontSize || 18,
                          fontFamily: el.fontFamily || '맑은 고딕',
                          color: el.color || '#000000',
                          fontWeight: el.bold ? 'bold' : 'normal',
                          fontStyle: el.italic ? 'italic' : 'normal',
                          textAlign: (el.align as any) || 'center'
                        }}
                      >
                        {el.text}
                      </div>
                    )
                  }
                  return null
                })}
                {/* Fallback: show texts if no positioned elements */}
                {currentSlide.elements.length === 0 && currentSlide.texts.length > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center p-4">
                    <div className="text-black text-center text-lg leading-relaxed">
                      {currentSlide.texts.join('\n')}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-[var(--text-secondary)]">슬라이드가 없습니다</div>
        )}

        {/* Right Arrow */}
        <button
          onClick={handleNext}
          disabled={currentSlideIndex >= hymnSlides.length - 1 || !currentSlide}
          className="flex-shrink-0 w-10 h-20 flex items-center justify-center rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] disabled:opacity-20 disabled:hover:bg-[var(--bg-tertiary)] transition-colors"
        >
          <ChevronRight size={28} />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between p-2 border-t border-[var(--border)] bg-[var(--bg-secondary)]">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            disabled={currentSlideIndex === 0}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm min-w-[4rem] text-center">
            {hymnSlides.length > 0 ? `${currentSlideIndex + 1} / ${hymnSlides.length}` : '0 / 0'}
          </span>
          <button
            onClick={handleNext}
            disabled={currentSlideIndex >= hymnSlides.length - 1}
            className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Slide thumbnails */}
        <div className="flex gap-1 overflow-x-auto max-w-[50%]">
          {hymnSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={`min-w-[2rem] h-6 text-xs rounded border transition-colors ${
                i === currentSlideIndex
                  ? 'border-[var(--accent)] bg-[var(--accent)]/20 text-[var(--accent)]'
                  : 'border-[var(--border)] hover:border-[var(--text-secondary)]'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          onClick={handleSendToProjection}
          disabled={!currentSlide}
          className="flex items-center gap-1 px-3 py-1.5 text-sm rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white transition-colors"
        >
          <Monitor size={14} />
          송출
        </button>
      </div>
    </div>
  )
}
