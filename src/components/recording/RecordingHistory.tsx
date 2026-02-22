import { useRecordingStore } from '@/stores/recordingStore'
import { FileVideo } from 'lucide-react'

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}분 ${s}초`
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
}

interface RecordingHistoryProps {
  onUseAsBackground?: (filePath: string) => void
}

export function RecordingHistory({ onUseAsBackground }: RecordingHistoryProps) {
  const { recordingHistory } = useRecordingStore()

  if (recordingHistory.length === 0) {
    return (
      <div className="text-center py-8 text-[var(--text-secondary)] text-sm">
        녹화 이력이 없습니다
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {[...recordingHistory].reverse().map((rec, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] transition-colors"
        >
          <FileVideo size={20} className="text-[var(--accent)] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate">{rec.filePath.split(/[/\\]/).pop()}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {new Date(rec.date).toLocaleString('ko-KR')} | {formatDuration(rec.duration)} | {formatSize(rec.size)}
            </p>
          </div>
          {onUseAsBackground && (
            <button
              onClick={() => onUseAsBackground(rec.filePath)}
              className="text-xs px-2 py-1 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors flex-shrink-0"
            >
              배경으로 사용
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
