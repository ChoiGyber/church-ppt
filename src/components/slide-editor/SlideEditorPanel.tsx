import { SlideCanvas } from './SlideCanvas'
import { SlideToolbar } from './SlideToolbar'
import { PropertyPanel } from './PropertyPanel'
import { SlideList } from './SlideList'
import { useSlideStore } from '@/stores/slideStore'
import { useProjectionStore } from '@/stores/projectionStore'
import { useRecordingStore } from '@/stores/recordingStore'
import { Monitor, FileVideo } from 'lucide-react'

/** Convert a local file path to a local-media:// protocol URL */
function toLocalMediaUrl(filePath: string): string {
  return `local-media://file/${filePath.replace(/\\/g, '/')}`
}

export function SlideEditorPanel() {
  const { getCurrentSlide } = useSlideStore()
  const { sendToProjection } = useProjectionStore()
  const { recordingHistory } = useRecordingStore()

  const currentSlide = getCurrentSlide()
  const videoSrc = currentSlide?.background.type === 'video' && currentSlide.background.value
    ? toLocalMediaUrl(currentSlide.background.value)
    : ''

  const handleVideoBackground = async () => {
    const filePath = await window.electronAPI.file.selectVideoFile()
    if (!filePath) return
    useSlideStore.getState().setBackground({ type: 'video', value: filePath })
  }

  const handleSendToProjection = () => {
    const slide = getCurrentSlide()
    if (!slide) return
    sendToProjection({
      type: 'slide',
      slide,
      videoSrc: slide.background.type === 'video' ? videoSrc : undefined
    })
  }

  const handleRecordingAsBackground = (filePath: string) => {
    useSlideStore.getState().setBackground({ type: 'video', value: filePath })
  }

  const latestRecording = recordingHistory.length > 0
    ? recordingHistory[recordingHistory.length - 1]
    : null

  return (
    <div className="flex flex-col h-full">
      <SlideToolbar onVideoBackground={handleVideoBackground} />

      <div className="flex flex-1 overflow-hidden">
        {/* Slide List */}
        <SlideList />

        {/* Canvas Area */}
        <div className="flex-1 flex flex-col items-center justify-center overflow-auto p-4 bg-[var(--bg-primary)] relative">
          {videoSrc && (
            <video
              src={videoSrc}
              autoPlay
              loop
              muted
              className="absolute rounded"
              style={{
                width: 1920 * 0.5,
                height: 1080 * 0.5,
                objectFit: 'cover',
                zIndex: 0
              }}
            />
          )}
          <div style={{ position: 'relative', zIndex: 1 }}>
            <SlideCanvas scale={0.5} interactive={true} />
          </div>
        </div>

        {/* Property Panel */}
        <div className="w-56 border-l border-[var(--border)] bg-[var(--bg-secondary)] overflow-y-auto">
          <PropertyPanel />
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between gap-2 p-2 border-t border-[var(--border)] bg-[var(--bg-secondary)]">
        {/* Latest recording shortcut */}
        {latestRecording && (
          <button
            onClick={() => handleRecordingAsBackground(latestRecording.filePath)}
            className="flex items-center gap-1 px-3 py-2 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] text-[var(--text-secondary)] hover:text-white transition-colors"
            title={`최근 녹화: ${latestRecording.filePath.split(/[/\\]/).pop()}`}
          >
            <FileVideo size={14} />
            녹화물 배경 적용
          </button>
        )}
        {!latestRecording && <div />}

        <button
          onClick={handleSendToProjection}
          className="flex items-center gap-1 px-4 py-2 text-sm rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
        >
          <Monitor size={14} />
          현재 슬라이드 송출
        </button>
      </div>
    </div>
  )
}
