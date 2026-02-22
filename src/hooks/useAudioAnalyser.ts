import { useEffect, useRef, useCallback } from 'react'
import type { AudioLevelData } from '@/types'

interface UseAudioAnalyserOptions {
  stream: MediaStream | null
  gain: number
  onLevel: (level: AudioLevelData) => void
}

export function useAudioAnalyser({ stream, gain, onLevel }: UseAudioAnalyserOptions) {
  const ctxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number>(0)

  const analyse = useCallback(() => {
    if (!analyserRef.current) return

    const analyser = analyserRef.current
    const bufferLength = analyser.fftSize
    const dataArray = new Float32Array(bufferLength)
    analyser.getFloatTimeDomainData(dataArray)

    let sumSquares = 0
    let peak = 0
    for (let i = 0; i < bufferLength; i++) {
      const val = Math.abs(dataArray[i])
      sumSquares += dataArray[i] * dataArray[i]
      if (val > peak) peak = val
    }

    const rms = Math.sqrt(sumSquares / bufferLength)
    const clipping = peak >= 0.95

    onLevel({ peak, rms, clipping })
    rafRef.current = requestAnimationFrame(analyse)
  }, [onLevel])

  // Update gain value reactively
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = gain
    }
  }, [gain])

  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) {
      // Cleanup if stream is removed
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {})
        ctxRef.current = null
      }
      sourceRef.current = null
      gainNodeRef.current = null
      analyserRef.current = null
      onLevel({ peak: 0, rms: 0, clipping: false })
      return
    }

    const ctx = new AudioContext()
    const source = ctx.createMediaStreamSource(stream)
    const gainNode = ctx.createGain()
    const analyser = ctx.createAnalyser()

    gainNode.gain.value = gain
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.3

    // Chain: source → gain → analyser (NOT connected to destination to avoid feedback)
    source.connect(gainNode)
    gainNode.connect(analyser)

    ctxRef.current = ctx
    sourceRef.current = source
    gainNodeRef.current = gainNode
    analyserRef.current = analyser

    rafRef.current = requestAnimationFrame(analyse)

    return () => {
      cancelAnimationFrame(rafRef.current)
      source.disconnect()
      gainNode.disconnect()
      analyser.disconnect()
      ctx.close().catch(() => {})
      ctxRef.current = null
      sourceRef.current = null
      gainNodeRef.current = null
      analyserRef.current = null
    }
  }, [stream, analyse, gain, onLevel])
}
