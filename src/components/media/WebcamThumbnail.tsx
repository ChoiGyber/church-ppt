import { useEffect, useRef } from 'react'

interface WebcamThumbnailProps {
  stream: MediaStream | null
  width?: number
  height?: number
}

export function WebcamThumbnail({ stream, width = 80, height = 45 }: WebcamThumbnailProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  if (!stream) {
    return (
      <div
        className="rounded bg-[var(--bg-tertiary)] flex items-center justify-center"
        style={{ width, height }}
      >
        <span className="text-[8px] text-[var(--text-secondary)]">카메라 없음</span>
      </div>
    )
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      playsInline
      className="rounded object-cover"
      style={{ width, height }}
    />
  )
}
