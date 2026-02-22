import { useEffect, useCallback, useState } from 'react'
import { useRecordingStore } from '@/stores/recordingStore'
import { useMediaStore } from '@/stores/mediaStore'
import { useSlideStore } from '@/stores/slideStore'
import { useAudioAnalyser } from '@/hooks/useAudioAnalyser'
import { QUALITY_CONFIGS } from '@/services/recordingEngine'
import { RecordingHistory } from './RecordingHistory'
import { AudioLevelMeter } from '../media/AudioLevelMeter'
import { VolumeControl } from '../media/VolumeControl'
import { WebcamThumbnail } from '../media/WebcamThumbnail'
import { Circle, Pause, Square, FolderOpen, Camera, Mic, RefreshCw, AlertTriangle, X } from 'lucide-react'
import type { RecordingQuality, RecordingMode } from '@/types'

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
}

function formatBitrate(bps: number): string {
  if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(1)} Mbps`
  return `${(bps / 1_000).toFixed(0)} Kbps`
}

const VIDEO_BITRATE_PRESETS = [
  { label: '1 Mbps', value: 1_000_000 },
  { label: '2.5 Mbps', value: 2_500_000 },
  { label: '5 Mbps', value: 5_000_000 },
  { label: '8 Mbps', value: 8_000_000 },
  { label: '10 Mbps', value: 10_000_000 },
  { label: '15 Mbps', value: 15_000_000 },
  { label: '20 Mbps', value: 20_000_000 },
  { label: '30 Mbps', value: 30_000_000 }
]

const AUDIO_BITRATE_PRESETS = [
  { label: '64 Kbps', value: 64_000 },
  { label: '128 Kbps', value: 128_000 },
  { label: '192 Kbps', value: 192_000 },
  { label: '256 Kbps', value: 256_000 },
  { label: '320 Kbps', value: 320_000 }
]

/** Modal alert popup */
function AlertModal({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl shadow-2xl p-6 max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-red-500/20 flex-shrink-0">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold mb-1">녹화를 시작할 수 없습니다</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">{message}</p>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--bg-tertiary)] flex-shrink-0">
            <X size={14} />
          </button>
        </div>
        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  )
}

export function RecordingPanel() {
  const {
    state, settings, elapsedMs, fileSizeEstimate,
    setMode, setQuality, setVideoBitrate, setAudioBitrate,
    setSavePath, setIncludeAudio,
    startRecording, pauseRecording, resumeRecording, stopRecording,
    loadDefaults
  } = useRecordingStore()

  const {
    videoDevices, audioDevices, config, videoStream, audioStream,
    audioLevel, audioGain, deviceError, isEnumerating,
    enumerateDevices, setVideoDevice, setAudioDevice, setAudioGain, setAudioLevel
  } = useMediaStore()

  const [alertMessage, setAlertMessage] = useState<string | null>(null)

  // Audio analyser for this panel
  useAudioAnalyser({
    stream: audioStream,
    gain: audioGain,
    onLevel: useCallback((level) => setAudioLevel(level), [setAudioLevel])
  })

  useEffect(() => {
    loadDefaults()
    enumerateDevices()
  }, [loadDefaults, enumerateDevices])

  const handleSelectPath = async () => {
    const path = await window.electronAPI.recording.selectSavePath()
    if (path) setSavePath(path)
  }

  const handleUseAsBackground = (filePath: string) => {
    useSlideStore.getState().setBackground({ type: 'video', value: filePath })
  }

  const handleStartRecording = async () => {
    // Validate: composite mode requires a camera
    if (settings.mode === 'composite' && !config.videoDeviceId) {
      setAlertMessage(
        '합성 모드로 녹화하려면 카메라가 필요합니다.\n\n' +
        '위의 "입력 장치" 섹션에서 카메라를 선택해주세요.\n' +
        '장치가 보이지 않으면 "새로고침" 버튼을 눌러주세요.'
      )
      return
    }

    // Validate: audio included but no mic
    if (settings.includeAudio && !config.audioDeviceId) {
      setAlertMessage(
        '오디오를 포함하려면 마이크가 필요합니다.\n\n' +
        '위의 "입력 장치" 섹션에서 마이크를 선택하거나,\n' +
        '"오디오 포함" 체크를 해제해주세요.'
      )
      return
    }

    // Validate: no devices loaded at all
    if (videoDevices.length === 0 && audioDevices.length === 0) {
      setAlertMessage(
        '입력 장치가 로드되지 않았습니다.\n\n' +
        '"새로고침" 버튼을 눌러 장치를 다시 불러오세요.\n' +
        '문제가 지속되면 앱을 재시작해 주세요.'
      )
      return
    }

    await startRecording()
  }

  const isRecording = state !== 'idle'

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Alert Modal */}
      {alertMessage && (
        <AlertModal message={alertMessage} onClose={() => setAlertMessage(null)} />
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-6">

        {/* === Device Section === */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium">입력 장치</h3>
            <button
              onClick={enumerateDevices}
              disabled={isEnumerating}
              className="flex items-center gap-1 px-2 py-1 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] text-[var(--text-secondary)] hover:text-white transition-colors disabled:opacity-50"
              title="장치 목록 새로고침"
            >
              <RefreshCw size={12} className={isEnumerating ? 'animate-spin' : ''} />
              {isEnumerating ? '로딩 중...' : '새로고침'}
            </button>
          </div>

          {/* Device error banner */}
          {deviceError && (
            <div className="flex items-center gap-2 p-2.5 mb-3 rounded-lg bg-red-500/10 border border-red-500/30">
              <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />
              <span className="text-xs text-red-400">{deviceError}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Camera */}
            <div className="p-3 rounded-lg bg-[var(--bg-tertiary)]">
              <div className="flex items-center gap-2 mb-2">
                <Camera size={14} className="text-[var(--accent)]" />
                <span className="text-xs font-medium">카메라</span>
                {!isEnumerating && videoDevices.length === 0 && (
                  <span className="text-[10px] text-yellow-500">감지된 카메라 없음</span>
                )}
                {!isEnumerating && videoDevices.length > 0 && (
                  <span className="text-[10px] text-green-500">{videoDevices.length}개 감지</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={config.videoDeviceId ?? ''}
                  onChange={(e) => setVideoDevice(e.target.value || null)}
                  className="flex-1 text-xs bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded px-2 py-1.5"
                >
                  <option value="">카메라 사용 안함</option>
                  {videoDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <WebcamThumbnail stream={videoStream} width={96} height={54} />
              </div>
            </div>

            {/* Microphone */}
            <div className="p-3 rounded-lg bg-[var(--bg-tertiary)]">
              <div className="flex items-center gap-2 mb-2">
                <Mic size={14} className="text-[var(--accent)]" />
                <span className="text-xs font-medium">마이크</span>
                {!isEnumerating && audioDevices.length === 0 && (
                  <span className="text-[10px] text-yellow-500">감지된 마이크 없음</span>
                )}
                {!isEnumerating && audioDevices.length > 0 && (
                  <span className="text-[10px] text-green-500">{audioDevices.length}개 감지</span>
                )}
              </div>
              <div className="space-y-2">
                <select
                  value={config.audioDeviceId ?? ''}
                  onChange={(e) => setAudioDevice(e.target.value || null)}
                  className="w-full text-xs bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded px-2 py-1.5"
                >
                  <option value="">마이크 사용 안함</option>
                  {audioDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
                {config.audioDeviceId && (
                  <div className="flex items-center gap-2">
                    <AudioLevelMeter level={audioLevel} width={160} height={8} />
                    <VolumeControl gain={audioGain} onChange={setAudioGain} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* === Recording Settings === */}
        <section>
          <h3 className="text-sm font-medium mb-3">녹화 설정</h3>

          <div className="space-y-3">
            {/* Mode */}
            <div>
              <label className="text-xs text-[var(--text-secondary)] block mb-1">녹화 모드</label>
              <div className="flex gap-2">
                {([
                  { value: 'projection', label: '프로젝션' },
                  { value: 'composite', label: '합성 (웹캠+프로젝션)' }
                ] as { value: RecordingMode; label: string }[]).map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setMode(opt.value)}
                    disabled={isRecording}
                    className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                      settings.mode === opt.value
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--accent)]'
                    } disabled:opacity-50`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality preset */}
            <div>
              <label className="text-xs text-[var(--text-secondary)] block mb-1">해상도</label>
              <div className="flex gap-2">
                {(Object.keys(QUALITY_CONFIGS) as RecordingQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    disabled={isRecording}
                    className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                      settings.quality === q
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--accent)]'
                    } disabled:opacity-50`}
                  >
                    {QUALITY_CONFIGS[q].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Video Bitrate */}
            <div>
              <label className="text-xs text-[var(--text-secondary)] block mb-1">
                영상 비트레이트: <span className="font-mono text-[var(--text-primary)]">{formatBitrate(settings.videoBitrate)}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={500_000}
                  max={50_000_000}
                  step={500_000}
                  value={settings.videoBitrate}
                  onChange={(e) => setVideoBitrate(Number(e.target.value))}
                  disabled={isRecording}
                  className="flex-1 h-1.5 accent-[var(--accent)]"
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {VIDEO_BITRATE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setVideoBitrate(p.value)}
                    disabled={isRecording}
                    className={`px-2 py-0.5 text-[10px] rounded border transition-colors ${
                      settings.videoBitrate === p.value
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--accent)]'
                    } disabled:opacity-50`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audio Bitrate */}
            <div>
              <label className="text-xs text-[var(--text-secondary)] block mb-1">
                오디오 비트레이트: <span className="font-mono text-[var(--text-primary)]">{formatBitrate(settings.audioBitrate)}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={32_000}
                  max={320_000}
                  step={16_000}
                  value={settings.audioBitrate}
                  onChange={(e) => setAudioBitrate(Number(e.target.value))}
                  disabled={isRecording}
                  className="flex-1 h-1.5 accent-[var(--accent)]"
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {AUDIO_BITRATE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setAudioBitrate(p.value)}
                    disabled={isRecording}
                    className={`px-2 py-0.5 text-[10px] rounded border transition-colors ${
                      settings.audioBitrate === p.value
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--bg-tertiary)] border-[var(--border)] hover:border-[var(--accent)]'
                    } disabled:opacity-50`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audio include */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="includeAudio"
                checked={settings.includeAudio}
                onChange={(e) => setIncludeAudio(e.target.checked)}
                disabled={isRecording}
                className="accent-[var(--accent)]"
              />
              <label htmlFor="includeAudio" className="text-xs">
                오디오 포함 {!audioStream && <span className="text-[var(--text-secondary)]">(마이크 미선택)</span>}
              </label>
            </div>

            {/* Save Path */}
            <div>
              <label className="text-xs text-[var(--text-secondary)] block mb-1">저장 위치</label>
              <div className="flex items-center gap-2">
                <span className="text-xs truncate flex-1 bg-[var(--bg-tertiary)] rounded px-2 py-1 border border-[var(--border)]">
                  {settings.savePath || '기본 경로'}
                </span>
                <button
                  onClick={handleSelectPath}
                  disabled={isRecording}
                  className="p-1.5 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] border border-[var(--border)] transition-colors disabled:opacity-50"
                  title="폴더 선택"
                >
                  <FolderOpen size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* === Recording Controls === */}
        <section>
          <h3 className="text-sm font-medium mb-3">녹화 컨트롤</h3>

          <div className="flex flex-col items-center gap-4 p-6 rounded-lg bg-[var(--bg-tertiary)]">
            {/* Timer */}
            <div className="text-3xl font-mono tabular-nums">
              {formatTime(elapsedMs)}
            </div>

            {isRecording && (
              <div className="text-xs text-[var(--text-secondary)]">
                {settings.quality} | {formatBitrate(settings.videoBitrate)} | ~{formatSize(fileSizeEstimate)}
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center gap-3">
              {state === 'idle' && (
                <button
                  onClick={handleStartRecording}
                  className="flex items-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
                >
                  <Circle size={16} fill="currentColor" />
                  녹화 시작
                </button>
              )}

              {state === 'recording' && (
                <>
                  <button
                    onClick={pauseRecording}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-yellow-600 hover:bg-yellow-700 text-white text-sm transition-colors"
                  >
                    <Pause size={14} />
                    일시정지
                  </button>
                  <button
                    onClick={stopRecording}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white text-sm transition-colors"
                  >
                    <Square size={14} fill="currentColor" />
                    중지
                  </button>
                </>
              )}

              {state === 'paused' && (
                <>
                  <button
                    onClick={resumeRecording}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors"
                  >
                    <Circle size={14} fill="currentColor" />
                    재개
                  </button>
                  <button
                    onClick={stopRecording}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white text-sm transition-colors"
                  >
                    <Square size={14} fill="currentColor" />
                    중지
                  </button>
                </>
              )}
            </div>

            {state === 'recording' && (
              <div className="flex items-center gap-1.5">
                <Circle size={8} fill="currentColor" className="text-red-500 animate-pulse" />
                <span className="text-xs text-red-500">녹화 중</span>
              </div>
            )}
            {state === 'paused' && (
              <span className="text-xs text-yellow-500">일시정지</span>
            )}
          </div>
        </section>

        {/* === Recording History === */}
        <section>
          <h3 className="text-sm font-medium mb-3">녹화 이력</h3>
          <RecordingHistory onUseAsBackground={handleUseAsBackground} />
        </section>
      </div>
    </div>
  )
}
