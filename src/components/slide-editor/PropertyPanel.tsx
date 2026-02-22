import { useSlideStore } from '@/stores/slideStore'

export function PropertyPanel() {
  const { slides, currentSlideIndex, selectedElementId, updateElement } = useSlideStore()
  const currentSlide = slides[currentSlideIndex]
  const element = currentSlide?.elements.find((e) => e.id === selectedElementId)

  if (!element) {
    return (
      <div className="p-3 text-sm text-[var(--text-secondary)]">
        요소를 선택하세요
      </div>
    )
  }

  const handleChange = (key: string, value: any) => {
    updateElement(element.id, { [key]: value })
  }

  return (
    <div className="p-3 space-y-3 overflow-y-auto text-sm">
      <h3 className="font-medium text-[var(--text-primary)]">속성</h3>

      {/* Position */}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-xs text-[var(--text-secondary)]">X</span>
          <input
            type="number"
            value={Math.round(element.x)}
            onChange={(e) => handleChange('x', Number(e.target.value))}
            className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-[var(--text-secondary)]">Y</span>
          <input
            type="number"
            value={Math.round(element.y)}
            onChange={(e) => handleChange('y', Number(e.target.value))}
            className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-[var(--text-secondary)]">너비</span>
          <input
            type="number"
            value={Math.round(element.width)}
            onChange={(e) => handleChange('width', Number(e.target.value))}
            className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-[var(--text-secondary)]">높이</span>
          <input
            type="number"
            value={Math.round(element.height)}
            onChange={(e) => handleChange('height', Number(e.target.value))}
            className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
          />
        </label>
      </div>

      {/* Rotation */}
      <label className="block space-y-1">
        <span className="text-xs text-[var(--text-secondary)]">회전 (°)</span>
        <input
          type="number"
          value={Math.round(element.rotation)}
          onChange={(e) => handleChange('rotation', Number(e.target.value))}
          className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
        />
      </label>

      {/* Opacity */}
      <label className="block space-y-1">
        <span className="text-xs text-[var(--text-secondary)]">투명도</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={element.opacity ?? 1}
          onChange={(e) => handleChange('opacity', Number(e.target.value))}
          className="w-full"
        />
      </label>

      {/* Text Properties */}
      {element.type === 'text' && (
        <>
          <div className="border-t border-[var(--border)] pt-3">
            <h4 className="text-xs text-[var(--text-secondary)] mb-2">텍스트</h4>
            <textarea
              value={element.text || ''}
              onChange={(e) => handleChange('text', e.target.value)}
              rows={3}
              className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">글꼴 크기</span>
              <input
                type="number"
                value={element.fontSize || 32}
                onChange={(e) => handleChange('fontSize', Number(e.target.value))}
                className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">글꼴</span>
              <select
                value={element.fontFamily || '맑은 고딕'}
                onChange={(e) => handleChange('fontFamily', e.target.value)}
                className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
              >
                <option value="맑은 고딕">맑은 고딕</option>
                <option value="나눔고딕">나눔고딕</option>
                <option value="나눔명조">나눔명조</option>
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">색상</span>
              <input
                type="color"
                value={element.fill || '#ffffff'}
                onChange={(e) => handleChange('fill', e.target.value)}
                className="w-full h-8 rounded border border-[var(--border)] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">정렬</span>
              <select
                value={element.align || 'center'}
                onChange={(e) => handleChange('align', e.target.value)}
                className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
              >
                <option value="left">왼쪽</option>
                <option value="center">가운데</option>
                <option value="right">오른쪽</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">스타일</span>
              <select
                value={element.fontStyle || 'normal'}
                onChange={(e) => handleChange('fontStyle', e.target.value)}
                className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
              >
                <option value="normal">보통</option>
                <option value="bold">굵게</option>
                <option value="italic">기울임</option>
                <option value="bold italic">굵은 기울임</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">외곽선 색</span>
              <input
                type="color"
                value={element.strokeColor || '#000000'}
                onChange={(e) => handleChange('strokeColor', e.target.value)}
                className="w-full h-8 rounded border border-[var(--border)] cursor-pointer"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-[var(--text-secondary)]">외곽선 두께</span>
            <input
              type="number"
              min="0"
              max="20"
              value={element.strokeWidth || 0}
              onChange={(e) => handleChange('strokeWidth', Number(e.target.value))}
              className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
            />
          </label>
        </>
      )}

      {/* Shape Properties */}
      {element.type === 'shape' && (
        <div className="border-t border-[var(--border)] pt-3 space-y-2">
          <h4 className="text-xs text-[var(--text-secondary)]">도형</h4>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">채우기 색</span>
              <input
                type="color"
                value={element.shapeFill || '#6c63ff'}
                onChange={(e) => handleChange('shapeFill', e.target.value)}
                className="w-full h-8 rounded border border-[var(--border)] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--text-secondary)]">외곽선 색</span>
              <input
                type="color"
                value={element.shapeStroke || '#ffffff'}
                onChange={(e) => handleChange('shapeStroke', e.target.value)}
                className="w-full h-8 rounded border border-[var(--border)] cursor-pointer"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs text-[var(--text-secondary)]">외곽선 두께</span>
            <input
              type="number"
              min="0"
              max="20"
              value={element.shapeStrokeWidth || 0}
              onChange={(e) => handleChange('shapeStrokeWidth', Number(e.target.value))}
              className="w-full px-2 py-1 rounded bg-[var(--bg-tertiary)] border border-[var(--border)] text-[var(--text-primary)]"
            />
          </label>
        </div>
      )}
    </div>
  )
}
