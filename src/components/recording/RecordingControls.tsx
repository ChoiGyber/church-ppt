import { useState } from 'react'
import { Circle, Pause, Square, AlertTriangle, X } from 'lucide-react'
import { useRecordingStore } from '@/stores/recordingStore'
import { useMediaStore } from '@/stores/mediaStore'

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

export function RecordingControls() {
  const { state, elapsedMs, fileSizeEstimate, settings, startRecording, pauseRecording, resumeRecording, stopRecording } = useRecordingStore()
  const { videoDevices, audioDevices, config } = useMediaStore()
  const [alertMsg, setAlertMsg] = useState<string | null>(null)

  const handleStart = async () => {
    if (settings.mode === 'composite' && !config.videoDeviceId) {
      setAlertMsg('합성 모드에는 카메라가 필요합니다.\n녹화 탭에서 카메라를 선택해주세요.')
      return
    }
    if (settings.includeAudio && !config.audioDeviceId) {
      setAlertMsg('오디오 포함 시 마이크가 필요합니다.\n녹화 탭에서 마이크를 선택하거나 오디오 포함을 해제해주세요.')
      return
    }
    if (videoDevices.length === 0 && audioDevices.length === 0) {
      setAlertMsg('입력 장치가 로드되지 않았습니다.\n녹화 탭에서 장치를 새로고침해주세요.')
      return
    }
    await startRecording()
  }

  if (state === 'idle') {
    return (
      <>
        {alertMsg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setAlertMsg(null)}>
            <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl shadow-2xl p-5 max-w-xs mx-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-xs font-semibold mb-1">녹화 불가</h4>
                  <p className="text-[11px] text-[var(--text-secondary)] whitespace-pre-line">{alertMsg}</p>
                </div>
                <button onClick={() => setAlertMsg(null)} className="p-0.5 rounded hover:bg-[var(--bg-tertiary)] flex-shrink-0">
                  <X size={12} />
                </button>
              </div>
              <div className="flex justify-end mt-3">
                <button onClick={() => setAlertMsg(null)} className="px-3 py-1 text-[11px] rounded bg-[var(--accent)] text-white">확인</button>
              </div>
            </div>
          </div>
        )}
        <button
          onClick={handleStart}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-700 text-white transition-colors"
          title="녹화 시작"
        >
          <Circle size={10} fill="currentColor" />
          REC
        </button>
      </>
    )
  }

  return (
    <div className="flex items-center gap-1.5">
      {/* Recording indicator */}
      <span className={`flex items-center gap-1 text-xs font-mono ${state === 'recording' ? 'text-red-500' : 'text-yellow-500'}`}>
        <Circle size={8} fill="currentColor" className={state === 'recording' ? 'animate-pulse' : ''} />
        {formatTime(elapsedMs)}
      </span>

      <span className="text-[10px] text-[var(--text-secondary)]">
        {settings.quality} ~{formatSize(fileSizeEstimate)}
      </span>

      {/* Pause/Resume */}
      <button
        onClick={state === 'recording' ? pauseRecording : resumeRecording}
        className="p-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title={state === 'recording' ? '일시정지' : '재개'}
      >
        {state === 'recording' ? <Pause size={12} /> : <Circle size={12} fill="currentColor" className="text-red-500" />}
      </button>

      {/* Stop */}
      <button
        onClick={stopRecording}
        className="p-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="녹화 중지"
      >
        <Square size={12} fill="currentColor" />
      </button>
    </div>
  )
}
