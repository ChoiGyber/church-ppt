import { useBibleStore } from '@/stores/bibleStore'
import { ImagePlus, Video, X, Type } from 'lucide-react'

export function BibleProjectionSettingsPanel() {
  const { projectionSettings, setProjectionSettings, setBackground } = useBibleStore()

  const handleSelectImage = async () => {
    const filePath = await window.electronAPI.file.selectImageFile()
    if (!filePath) return
    const dataUrl = await window.electronAPI.file.readFileAsDataUrl(filePath)
    setBackground('image', dataUrl)
  }

  const handleSelectVideo = async () => {
    const filePath = await window.electronAPI.file.selectVideoFile()
    if (!filePath) return
    // For video, store the file path directly (will be converted to file:// protocol)
    setBackground('video', filePath)
  }

  const handleClearBackground = () => {
    setBackground('none', '')
  }

  return (
    <div className="p-3 border-b border-[var(--border)] bg-[var(--bg-secondary)] space-y-3">
      <div className="text-xs font-medium text-[var(--text-secondary)]">송출 설정</div>

      {/* Background */}
      <div className="space-y-1.5">
        <div className="text-xs text-[var(--text-secondary)]">배경</div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSelectImage}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded border transition-colors ${
              projectionSettings.backgroundType === 'image'
                ? 'border-[var(--accent)] bg-[var(--accent)]/20 text-[var(--accent)]'
                : 'border-[var(--border)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <ImagePlus size={12} />
            이미지
          </button>
          <button
            onClick={handleSelectVideo}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded border transition-colors ${
              projectionSettings.backgroundType === 'video'
                ? 'border-[var(--accent)] bg-[var(--accent)]/20 text-[var(--accent)]'
                : 'border-[var(--border)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <Video size={12} />
            영상
          </button>
          {projectionSettings.backgroundType !== 'none' && (
            <button
              onClick={handleClearBackground}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors"
            >
              <X size={12} />
              제거
            </button>
          )}
        </div>
        {/* Background preview */}
        {projectionSettings.backgroundType === 'image' && projectionSettings.backgroundValue && (
          <div className="w-full h-16 rounded overflow-hidden bg-black">
            <img
              src={projectionSettings.backgroundValue}
              className="w-full h-full object-cover"
              alt="배경 미리보기"
            />
          </div>
        )}
        {projectionSettings.backgroundType === 'video' && projectionSettings.backgroundValue && (
          <div className="text-xs text-[var(--text-secondary)] truncate">
            {projectionSettings.backgroundValue.split(/[/\\]/).pop()}
          </div>
        )}
      </div>

      {/* Font Size */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Type size={12} className="text-[var(--text-secondary)]" />
          <span className="text-xs text-[var(--text-secondary)]">글자 크기</span>
          <span className="text-xs font-mono text-[var(--accent)]">{projectionSettings.fontSize}px</span>
        </div>
        <input
          type="range"
          min={16}
          max={80}
          value={projectionSettings.fontSize}
          onChange={(e) => setProjectionSettings({ fontSize: parseInt(e.target.value) })}
          className="w-full h-1.5 accent-[var(--accent)]"
        />
        <div className="flex justify-between text-[10px] text-[var(--text-secondary)]">
          <span>16</span>
          <span>80</span>
        </div>
      </div>

      {/* Font Color */}
      <div className="space-y-1.5">
        <div className="text-xs text-[var(--text-secondary)]">글자 색상</div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={projectionSettings.fontColor}
            onChange={(e) => setProjectionSettings({ fontColor: e.target.value })}
            className="w-8 h-8 rounded border border-[var(--border)] cursor-pointer"
          />
          <div className="flex gap-1">
            {['#FFFFFF', '#FFFF00', '#00FF00', '#00FFFF', '#FF9900', '#FF0000'].map((color) => (
              <button
                key={color}
                onClick={() => setProjectionSettings({ fontColor: color })}
                className={`w-6 h-6 rounded border-2 transition-colors ${
                  projectionSettings.fontColor === color ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
