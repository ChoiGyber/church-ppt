import type { RecordingQuality, RecordingQualityConfig } from '@/types'

export const QUALITY_CONFIGS: Record<RecordingQuality, RecordingQualityConfig> = {
  '720p': { label: '720p HD', width: 1280, height: 720, videoBitrate: 2_500_000, audioBitrate: 128_000 },
  '1080p': { label: '1080p Full HD', width: 1920, height: 1080, videoBitrate: 5_000_000, audioBitrate: 192_000 },
  '4k': { label: '4K UHD', width: 3840, height: 2160, videoBitrate: 15_000_000, audioBitrate: 256_000 }
}

export interface RecordingEngineOptions {
  quality: RecordingQuality
  includeAudio: boolean
  audioStream?: MediaStream | null
  videoBitrate?: number  // custom override (bps)
  audioBitrate?: number  // custom override (bps)
  onDataAvailable: (chunk: Blob) => void
  onStop: () => void
  onError: (error: Error) => void
}

export class RecordingEngine {
  private mediaRecorder: MediaRecorder | null = null
  private chunks: Blob[] = []
  private canvas: HTMLCanvasElement | null = null
  private canvasCtx: CanvasRenderingContext2D | null = null
  private animationId: number = 0
  private projectionVideo: HTMLVideoElement | null = null
  private webcamVideo: HTMLVideoElement | null = null

  getChunks(): Blob[] {
    return this.chunks
  }

  getMediaRecorder(): MediaRecorder | null {
    return this.mediaRecorder
  }

  /**
   * Start recording the projection window
   */
  async startProjectionRecording(opts: RecordingEngineOptions): Promise<void> {
    const config = QUALITY_CONFIGS[opts.quality]

    // Get projection window source ID from main process
    const sourceId = await window.electronAPI.recording.getProjectionSourceId()
    if (!sourceId) throw new Error('프로젝션 윈도우를 찾을 수 없습니다')

    // Use desktopCapturer-style constraints with mandatory
    const constraints: any = {
      audio: false,
      video: {
        mandatory: {
          chromeMediaSource: 'desktop',
          chromeMediaSourceId: sourceId,
          maxWidth: config.width,
          maxHeight: config.height,
          maxFrameRate: 30
        }
      }
    }

    const videoStream = await navigator.mediaDevices.getUserMedia(constraints)

    // Merge audio if requested
    let finalStream = videoStream
    if (opts.includeAudio && opts.audioStream) {
      const tracks = [
        ...videoStream.getVideoTracks(),
        ...opts.audioStream.getAudioTracks()
      ]
      finalStream = new MediaStream(tracks)
    }

    this.startRecorder(finalStream, config, opts.videoBitrate, opts.audioBitrate, opts)
  }

  /**
   * Start composite recording (webcam + projection overlay)
   */
  async startCompositeRecording(
    webcamStream: MediaStream | null,
    opts: RecordingEngineOptions
  ): Promise<void> {
    const config = QUALITY_CONFIGS[opts.quality]

    // Set up canvas for compositing
    this.canvas = document.createElement('canvas')
    this.canvas.width = config.width
    this.canvas.height = config.height
    this.canvasCtx = this.canvas.getContext('2d')!

    // Get projection source
    const sourceId = await window.electronAPI.recording.getProjectionSourceId()

    if (sourceId) {
      const constraints: any = {
        audio: false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: sourceId,
            maxWidth: config.width,
            maxHeight: config.height
          }
        }
      }
      const projStream = await navigator.mediaDevices.getUserMedia(constraints)
      this.projectionVideo = document.createElement('video')
      this.projectionVideo.srcObject = projStream
      this.projectionVideo.muted = true
      await this.projectionVideo.play()
    }

    // Webcam video
    if (webcamStream) {
      this.webcamVideo = document.createElement('video')
      this.webcamVideo.srcObject = webcamStream
      this.webcamVideo.muted = true
      await this.webcamVideo.play()
    }

    // Start composite render loop
    const drawFrame = () => {
      if (!this.canvasCtx || !this.canvas) return

      // Clear
      this.canvasCtx.fillStyle = '#000'
      this.canvasCtx.fillRect(0, 0, this.canvas.width, this.canvas.height)

      // Draw webcam full background
      if (this.webcamVideo && this.webcamVideo.readyState >= 2) {
        this.canvasCtx.drawImage(this.webcamVideo, 0, 0, this.canvas.width, this.canvas.height)
      }

      // Draw projection overlay
      if (this.projectionVideo && this.projectionVideo.readyState >= 2) {
        this.canvasCtx.drawImage(this.projectionVideo, 0, 0, this.canvas.width, this.canvas.height)
      }

      this.animationId = requestAnimationFrame(drawFrame)
    }
    drawFrame()

    // Get stream from canvas
    const canvasStream = this.canvas.captureStream(30)

    // Merge audio
    let finalStream = canvasStream
    if (opts.includeAudio && opts.audioStream) {
      const tracks = [
        ...canvasStream.getVideoTracks(),
        ...opts.audioStream.getAudioTracks()
      ]
      finalStream = new MediaStream(tracks)
    }

    this.startRecorder(finalStream, config, opts.videoBitrate, opts.audioBitrate, opts)
  }

  private startRecorder(
    stream: MediaStream,
    config: RecordingQualityConfig,
    customVideoBitrate: number | undefined,
    customAudioBitrate: number | undefined,
    opts: RecordingEngineOptions
  ): void {
    this.chunks = []

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm'

    this.mediaRecorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: customVideoBitrate || config.videoBitrate,
      audioBitsPerSecond: customAudioBitrate || config.audioBitrate
    })

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        this.chunks.push(e.data)
        opts.onDataAvailable(e.data)
      }
    }

    this.mediaRecorder.onstop = () => {
      opts.onStop()
    }

    this.mediaRecorder.onerror = (e: any) => {
      opts.onError(new Error(e.error?.message || '녹화 오류'))
    }

    this.mediaRecorder.start(1000) // collect data every 1 second
  }

  pause(): void {
    if (this.mediaRecorder?.state === 'recording') {
      this.mediaRecorder.pause()
    }
  }

  resume(): void {
    if (this.mediaRecorder?.state === 'paused') {
      this.mediaRecorder.resume()
    }
  }

  stop(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop()
    }

    // Stop composite render
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = 0
    }

    // Stop captured streams
    if (this.projectionVideo) {
      const stream = this.projectionVideo.srcObject as MediaStream
      stream?.getTracks().forEach((t) => t.stop())
      this.projectionVideo = null
    }
    if (this.webcamVideo) {
      // Don't stop webcam tracks - they belong to the media store
      this.webcamVideo = null
    }

    this.canvas = null
    this.canvasCtx = null
  }

  getBlob(): Blob {
    return new Blob(this.chunks, { type: 'video/webm' })
  }

  getTotalSize(): number {
    return this.chunks.reduce((sum, c) => sum + c.size, 0)
  }
}
