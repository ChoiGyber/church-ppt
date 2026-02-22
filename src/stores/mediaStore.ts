import { create } from 'zustand'
import type { MediaDeviceOption, AudioLevelData } from '@/types'

interface MediaState {
  videoDevices: MediaDeviceOption[]
  audioDevices: MediaDeviceOption[]
  config: {
    videoDeviceId: string | null
    audioDeviceId: string | null
    videoEnabled: boolean
    audioEnabled: boolean
  }
  videoStream: MediaStream | null
  audioStream: MediaStream | null
  audioLevel: AudioLevelData
  audioGain: number // 0.0 ~ 2.0
  deviceError: string | null
  isEnumerating: boolean

  enumerateDevices: () => Promise<void>
  setVideoDevice: (deviceId: string | null) => Promise<void>
  setAudioDevice: (deviceId: string | null) => Promise<void>
  startVideoStream: () => Promise<void>
  stopVideoStream: () => void
  startAudioStream: () => Promise<void>
  stopAudioStream: () => void
  setAudioGain: (gain: number) => void
  setAudioLevel: (level: AudioLevelData) => void
  cleanup: () => void
}

export const useMediaStore = create<MediaState>()((set, get) => ({
  videoDevices: [],
  audioDevices: [],
  config: {
    videoDeviceId: null,
    audioDeviceId: null,
    videoEnabled: false,
    audioEnabled: false
  },
  videoStream: null,
  audioStream: null,
  audioLevel: { peak: 0, rms: 0, clipping: false },
  audioGain: 1.0,
  deviceError: null,
  isEnumerating: false,

  enumerateDevices: async () => {
    set({ isEnumerating: true, deviceError: null })
    try {
      if (!navigator.mediaDevices) {
        set({ isEnumerating: false, deviceError: 'navigator.mediaDevices를 사용할 수 없습니다.' })
        return
      }

      // Step 1: Try to get permission via getUserMedia to unlock device labels
      const attempts: { constraints: MediaStreamConstraints; label: string }[] = [
        { constraints: { audio: true, video: true }, label: 'audio+video' },
        { constraints: { video: true }, label: 'video' },
        { constraints: { audio: true }, label: 'audio' }
      ]

      let gotPermission = false
      for (const attempt of attempts) {
        try {
          console.log(`[Media] Trying getUserMedia(${attempt.label})...`)
          const s = await navigator.mediaDevices.getUserMedia(attempt.constraints)
          s.getTracks().forEach((t) => t.stop())
          console.log(`[Media] getUserMedia(${attempt.label}) succeeded`)
          gotPermission = true
          break
        } catch (err) {
          console.warn(`[Media] getUserMedia(${attempt.label}) failed:`, (err as Error).message)
        }
      }

      // Step 2: Enumerate regardless of permission result
      console.log('[Media] Calling enumerateDevices...')
      const devices = await navigator.mediaDevices.enumerateDevices()
      console.log('[Media] Raw devices:', devices.map((d) => `${d.kind}: ${d.label || '(no label)'} [${d.deviceId.slice(0, 8)}]`))

      const videoDevices: MediaDeviceOption[] = devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({ deviceId: d.deviceId || `video-${i}`, label: d.label || `카메라 ${i + 1}`, kind: d.kind as 'videoinput' }))
      const audioDevices: MediaDeviceOption[] = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, i) => ({ deviceId: d.deviceId || `audio-${i}`, label: d.label || `마이크 ${i + 1}`, kind: d.kind as 'audioinput' }))

      console.log(`[Media] Found ${videoDevices.length} video, ${audioDevices.length} audio devices`)

      if (!gotPermission && videoDevices.length === 0 && audioDevices.length === 0) {
        set({
          videoDevices, audioDevices, isEnumerating: false,
          deviceError: '미디어 장치에 접근할 수 없습니다. 다른 앱에서 카메라를 사용 중이면 종료 후 새로고침하세요.'
        })
      } else if (!gotPermission && (videoDevices.length > 0 || audioDevices.length > 0)) {
        // Devices found but no labels (permission not fully granted)
        set({ videoDevices, audioDevices, isEnumerating: false })
      } else {
        set({ videoDevices, audioDevices, isEnumerating: false })
      }
    } catch (err) {
      console.error('[Media] enumerateDevices error:', err)
      set({ isEnumerating: false, deviceError: `장치 로드 실패: ${(err as Error).message}` })
    }
  },

  setVideoDevice: async (deviceId) => {
    const { config, stopVideoStream } = get()
    stopVideoStream()
    set({ config: { ...config, videoDeviceId: deviceId, videoEnabled: !!deviceId } })

    if (deviceId) {
      // Send deviceId to projection window via IPC
      await window.electronAPI?.display.sendMediaDeviceToProjection(deviceId)
      // Also start local preview stream
      await get().startVideoStream()
    } else {
      await window.electronAPI?.display.sendMediaDeviceToProjection(null)
    }
  },

  setAudioDevice: async (deviceId) => {
    const { config, stopAudioStream } = get()
    stopAudioStream()
    set({ config: { ...config, audioDeviceId: deviceId, audioEnabled: !!deviceId } })

    if (deviceId) {
      await get().startAudioStream()
    }
  },

  startVideoStream: async () => {
    const { config } = get()
    if (!config.videoDeviceId) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: config.videoDeviceId }, width: { ideal: 320 }, height: { ideal: 180 } }
      })
      set({ videoStream: stream })
    } catch (err) {
      console.error('Failed to start video stream:', err)
    }
  },

  stopVideoStream: () => {
    const { videoStream } = get()
    if (videoStream) {
      videoStream.getTracks().forEach((t) => t.stop())
      set({ videoStream: null })
    }
  },

  startAudioStream: async () => {
    const { config } = get()
    if (!config.audioDeviceId) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: config.audioDeviceId } }
      })
      set({ audioStream: stream })
    } catch (err) {
      console.error('Failed to start audio stream:', err)
    }
  },

  stopAudioStream: () => {
    const { audioStream } = get()
    if (audioStream) {
      audioStream.getTracks().forEach((t) => t.stop())
      set({ audioStream: null, audioLevel: { peak: 0, rms: 0, clipping: false } })
    }
  },

  setAudioGain: (gain) => {
    set({ audioGain: Math.max(0, Math.min(2, gain)) })
  },

  setAudioLevel: (level) => {
    set({ audioLevel: level })
  },

  cleanup: () => {
    const { stopVideoStream, stopAudioStream } = get()
    stopVideoStream()
    stopAudioStream()
  }
}))
