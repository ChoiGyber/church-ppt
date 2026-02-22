import { useState, useEffect, useCallback } from 'react'
import { useProjectionStore } from '@/stores/projectionStore'
import { useMediaStore } from '@/stores/mediaStore'
import { useAudioAnalyser } from '@/hooks/useAudioAnalyser'
import { AudioLevelMeter } from '../media/AudioLevelMeter'
import { VolumeControl } from '../media/VolumeControl'
import { WebcamThumbnail } from '../media/WebcamThumbnail'
import { DeviceSelector } from '../media/DeviceSelector'
import { RecordingControls } from '../recording/RecordingControls'
import { Monitor, MonitorOff, X, ScreenShare, ChevronLeft, ChevronRight, Camera } from 'lucide-react'
import type { DisplayInfo } from '@/types'

export function ProjectionPreview() {
  const { content, isLive, clearProjection, setLive, queue, queueIndex, next, prev } = useProjectionStore()
  const {
    videoDevices, audioDevices, config, videoStream, audioStream, audioLevel, audioGain,
    enumerateDevices, setVideoDevice, setAudioDevice, setAudioGain, setAudioLevel
  } = useMediaStore()

  const [displays, setDisplays] = useState<DisplayInfo[]>([])
  const [selectedDisplayId, setSelectedDisplayId] = useState<number | null>(null)

  // Audio analyser
  useAudioAnalyser({
    stream: audioStream,
    gain: audioGain,
    onLevel: useCallback((level) => setAudioLevel(level), [setAudioLevel])
  })

  useEffect(() => {
    loadDisplays()
    enumerateDevices()
  }, [enumerateDevices])

  const loadDisplays = async () => {
    const list = await window.electronAPI.display.getDisplays()
    setDisplays(list)

    const savedId = await window.electronAPI.settings.get('display.lastId')
    const savedDisplay = savedId ? list.find((d) => d.id === Number(savedId)) : null

    if (savedDisplay) {
      setSelectedDisplayId(savedDisplay.id)
      await window.electronAPI.display.setProjectionDisplay(savedDisplay.id)
    } else {
      const secondary = list.find((d) => !d.isPrimary)
      setSelectedDisplayId(secondary?.id ?? list[0]?.id ?? null)
    }
  }

  const handleDisplayChange = async (id: number) => {
    setSelectedDisplayId(id)
    await window.electronAPI.display.setProjectionDisplay(id)
    await window.electronAPI.settings.set('display.lastId', String(id))
  }

  const hasQueue = queue.length > 1
  const canPrev = hasQueue && queueIndex > 0
  const canNext = hasQueue && queueIndex < queue.length - 1

  return (
    <div className="border-t border-[var(--border)] bg-[var(--bg-secondary)]">
      {/* Row 1: Controls */}
      <div className="flex items-center gap-2 px-3 py-1.5">
        {/* Projection controls */}
        <span className="text-xs font-medium">송출</span>
        <div className="flex items-center gap-1">
          <ScreenShare size={12} className="text-[var(--text-secondary)]" />
          <select
            value={selectedDisplayId ?? ''}
            onChange={(e) => handleDisplayChange(Number(e.target.value))}
            className="text-xs bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border)] rounded px-1.5 py-0.5"
          >
            {displays.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        {hasQueue && (
          <span className="text-xs text-[var(--text-secondary)]">
            {queueIndex + 1} / {queue.length}
          </span>
        )}

        {/* Separator */}
        <div className="w-px h-4 bg-[var(--border)] mx-1" />

        {/* Webcam thumbnail + device selector */}
        <div className="flex items-center gap-1">
          <WebcamThumbnail stream={videoStream} width={56} height={32} />
          <div className="flex items-center gap-1">
            <Camera size={10} className="text-[var(--text-secondary)]" />
            <DeviceSelector
              devices={videoDevices}
              selectedDeviceId={config.videoDeviceId}
              onChange={setVideoDevice}
              placeholder="카메라 없음"
            />
          </div>
        </div>

        {/* Separator */}
        <div className="w-px h-4 bg-[var(--border)] mx-1" />

        {/* Audio section */}
        <div className="flex items-center gap-1">
          <DeviceSelector
            devices={audioDevices}
            selectedDeviceId={config.audioDeviceId}
            onChange={setAudioDevice}
            placeholder="마이크 없음"
          />
          <AudioLevelMeter level={audioLevel} width={80} height={6} />
          <VolumeControl gain={audioGain} onChange={setAudioGain} />
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Live toggle + clear */}
        <button
          onClick={() => setLive(!isLive)}
          className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
            isLive
              ? 'bg-[var(--success)] text-white'
              : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
          }`}
        >
          {isLive ? <Monitor size={12} /> : <MonitorOff size={12} />}
          {isLive ? '송출 중' : '송출 꺼짐'}
        </button>
        <button
          onClick={clearProjection}
          className="p-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
          title="화면 지우기"
        >
          <X size={14} />
        </button>
      </div>

      {/* Row 2: Preview + Recording */}
      <div className="flex items-center gap-2 px-3 pb-2">
        {/* Prev */}
        <button
          onClick={prev}
          disabled={!canPrev}
          className="flex-shrink-0 w-8 h-14 flex items-center justify-center rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] disabled:opacity-20 disabled:hover:bg-[var(--bg-tertiary)] transition-colors"
          title="이전 (←)"
        >
          <ChevronLeft size={20} />
        </button>

        {/* 16:9 Preview */}
        <div className="flex-1 relative bg-black rounded overflow-hidden" style={{ aspectRatio: '16/9', maxHeight: 120 }}>
          <div className="absolute inset-0 flex items-center justify-center text-white">
            {content.type === 'clear' && (
              <span className="text-xs text-gray-500">빈 화면</span>
            )}

            {content.type === 'bible' && content.bibleVerses && (
              <>
                {content.bibleSettings?.backgroundType === 'image' && content.bibleSettings.backgroundValue && (
                  <img
                    src={content.bibleSettings.backgroundValue}
                    className="absolute inset-0 w-full h-full object-cover"
                    alt=""
                  />
                )}
                <div className="relative text-center px-4 max-w-full z-10">
                  <p
                    className="text-[10px] leading-relaxed"
                    style={{
                      color: content.bibleSettings?.fontColor || '#FFFFFF',
                      textShadow: '1px 1px 3px rgba(0,0,0,0.8)'
                    }}
                  >
                    {content.bibleVerses[0]?.text}
                  </p>
                  <p
                    className="text-[8px] mt-0.5"
                    style={{
                      color: content.bibleSettings?.fontColor || '#FFFFFF',
                      opacity: 0.7,
                      textShadow: '1px 1px 3px rgba(0,0,0,0.8)'
                    }}
                  >
                    {content.bibleVerses[0]?.bookName} {content.bibleVerses[0]?.chapter}:
                    {content.bibleVerses[0]?.verse}
                    {content.bibleVersion ? ` (${content.bibleVersion})` : ''}
                  </p>
                </div>
              </>
            )}

            {content.type === 'slide' && content.slide && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor:
                    content.slide.background.type === 'color'
                      ? content.slide.background.value
                      : '#000'
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  {content.slide.elements
                    .filter((e) => e.type === 'text')
                    .slice(0, 1)
                    .map((el) => (
                      <span key={el.id} className="text-[9px] text-white px-2 text-center">
                        {el.text?.substring(0, 60)}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {content.type === 'hymn' && content.hymnSlide && (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: content.hymnSlide.backgroundImage
                    ? undefined
                    : (content.hymnSlide.backgroundColor || '#FFFFFF')
                }}
              >
                {content.hymnSlide.backgroundImage && (
                  <img
                    src={content.hymnSlide.backgroundImage}
                    className="absolute inset-0 w-full h-full object-cover"
                    alt=""
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="text-[9px] text-center px-2"
                    style={{
                      color: content.hymnSlide.backgroundImage ? '#fff' : '#000',
                      textShadow: content.hymnSlide.backgroundImage ? '1px 1px 3px rgba(0,0,0,0.8)' : undefined
                    }}
                  >
                    {content.hymnSlide.texts[0]?.substring(0, 60) || '찬송가'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Next */}
        <button
          onClick={next}
          disabled={!canNext}
          className="flex-shrink-0 w-8 h-14 flex items-center justify-center rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] disabled:opacity-20 disabled:hover:bg-[var(--bg-tertiary)] transition-colors"
          title="다음 (→)"
        >
          <ChevronRight size={20} />
        </button>

        {/* Separator */}
        <div className="w-px h-10 bg-[var(--border)] mx-1" />

        {/* Recording controls */}
        <RecordingControls />
      </div>
    </div>
  )
}
