import { create } from 'zustand'
import type { RecordingState, RecordingSettings, RecordingMode, RecordingQuality } from '@/types'
import { RecordingEngine, QUALITY_CONFIGS } from '@/services/recordingEngine'
import { useMediaStore } from './mediaStore'

interface RecordingStoreState {
  state: RecordingState
  settings: RecordingSettings
  elapsedMs: number
  fileSizeEstimate: number
  currentFilePath: string
  recordingHistory: { filePath: string; date: string; duration: number; size: number }[]

  setMode: (mode: RecordingMode) => void
  setQuality: (quality: RecordingQuality) => void
  setVideoBitrate: (bitrate: number) => void
  setAudioBitrate: (bitrate: number) => void
  setSavePath: (path: string) => void
  setIncludeAudio: (include: boolean) => void
  startRecording: () => Promise<void>
  pauseRecording: () => void
  resumeRecording: () => void
  stopRecording: () => Promise<void>
  loadDefaults: () => Promise<void>
}

let _engine: RecordingEngine | null = null
let _timerInterval: ReturnType<typeof setInterval> | null = null
let _startTime = 0
let _pausedElapsed = 0

export const useRecordingStore = create<RecordingStoreState>()((set, get) => ({
  state: 'idle',
  settings: {
    mode: 'projection',
    quality: '1080p',
    savePath: '',
    includeAudio: true,
    videoBitrate: QUALITY_CONFIGS['1080p'].videoBitrate,
    audioBitrate: QUALITY_CONFIGS['1080p'].audioBitrate
  },
  elapsedMs: 0,
  fileSizeEstimate: 0,
  currentFilePath: '',
  recordingHistory: [],

  setMode: (mode) => set((s) => ({ settings: { ...s.settings, mode } })),
  setQuality: (quality) => {
    const config = QUALITY_CONFIGS[quality]
    set((s) => ({
      settings: {
        ...s.settings,
        quality,
        videoBitrate: config.videoBitrate,
        audioBitrate: config.audioBitrate
      }
    }))
  },
  setVideoBitrate: (bitrate) => set((s) => ({ settings: { ...s.settings, videoBitrate: bitrate } })),
  setAudioBitrate: (bitrate) => set((s) => ({ settings: { ...s.settings, audioBitrate: bitrate } })),
  setSavePath: (path) => set((s) => ({ settings: { ...s.settings, savePath: path } })),
  setIncludeAudio: (include) => set((s) => ({ settings: { ...s.settings, includeAudio: include } })),

  startRecording: async () => {
    const { settings } = get()

    // Ensure save path
    let savePath = settings.savePath
    if (!savePath) {
      savePath = await window.electronAPI.recording.getDefaultPath()
      set((s) => ({ settings: { ...s.settings, savePath } }))
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const filePath = `${savePath}/recording_${timestamp}.webm`

    _engine = new RecordingEngine()
    const mediaStore = useMediaStore.getState()

    const opts = {
      quality: settings.quality,
      includeAudio: settings.includeAudio,
      audioStream: settings.includeAudio ? mediaStore.audioStream : null,
      videoBitrate: settings.videoBitrate,
      audioBitrate: settings.audioBitrate,
      onDataAvailable: () => {
        if (_engine) {
          set({ fileSizeEstimate: _engine.getTotalSize() })
        }
      },
      onStop: () => {
        // handled in stopRecording
      },
      onError: (err: Error) => {
        console.error('Recording error:', err)
        set({ state: 'idle' })
      }
    }

    try {
      if (settings.mode === 'projection') {
        await _engine.startProjectionRecording(opts)
      } else {
        await _engine.startCompositeRecording(mediaStore.videoStream, opts)
      }

      _startTime = Date.now()
      _pausedElapsed = 0
      _timerInterval = setInterval(() => {
        set({ elapsedMs: _pausedElapsed + (Date.now() - _startTime) })
      }, 100)

      set({ state: 'recording', currentFilePath: filePath, elapsedMs: 0, fileSizeEstimate: 0 })
    } catch (err) {
      console.error('Failed to start recording:', err)
      _engine = null
    }
  },

  pauseRecording: () => {
    if (_engine) {
      _engine.pause()
      _pausedElapsed += Date.now() - _startTime
      if (_timerInterval) clearInterval(_timerInterval)
      set({ state: 'paused' })
    }
  },

  resumeRecording: () => {
    if (_engine) {
      _engine.resume()
      _startTime = Date.now()
      _timerInterval = setInterval(() => {
        set({ elapsedMs: _pausedElapsed + (Date.now() - _startTime) })
      }, 100)
      set({ state: 'recording' })
    }
  },

  stopRecording: async () => {
    if (!_engine) return

    if (_timerInterval) {
      clearInterval(_timerInterval)
      _timerInterval = null
    }

    const { currentFilePath, elapsedMs } = get()

    // Stop the recorder and wait for the final data
    return new Promise<void>((resolve) => {
      const recorder = _engine!.getMediaRecorder()
      if (!recorder || recorder.state === 'inactive') {
        _engine = null
        set({ state: 'idle' })
        resolve()
        return
      }

      const originalOnStop = recorder.onstop
      recorder.onstop = async (e) => {
        if (originalOnStop) (originalOnStop as any).call(recorder, e)

        const blob = _engine!.getBlob()
        const totalSize = _engine!.getTotalSize()
        _engine!.stop()
        _engine = null

        // Save the file
        try {
          const arrayBuffer = await blob.arrayBuffer()
          await window.electronAPI.recording.saveBlob(arrayBuffer, currentFilePath)

          // Add to history
          set((s) => ({
            state: 'idle',
            recordingHistory: [
              ...s.recordingHistory,
              {
                filePath: currentFilePath,
                date: new Date().toISOString(),
                duration: elapsedMs,
                size: totalSize
              }
            ]
          }))
        } catch (err) {
          console.error('Failed to save recording:', err)
          set({ state: 'idle' })
        }

        resolve()
      }

      recorder.stop()
    })
  },

  loadDefaults: async () => {
    const defaultPath = await window.electronAPI.recording.getDefaultPath()
    set((s) => ({ settings: { ...s.settings, savePath: defaultPath } }))
  }
}))
