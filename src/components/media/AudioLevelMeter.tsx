import type { AudioLevelData } from '@/types'

interface AudioLevelMeterProps {
  level: AudioLevelData
  width?: number
  height?: number
}

export function AudioLevelMeter({ level, width = 120, height = 8 }: AudioLevelMeterProps) {
  // Convert RMS to dB-like percentage (0-1 range)
  const rmsPercent = Math.min(1, level.rms * 3) // amplify for visibility
  const peakPercent = Math.min(1, level.peak * 2)

  const getColor = (pct: number) => {
    if (pct > 0.85) return '#ef4444' // red
    if (pct > 0.6) return '#eab308' // yellow
    return '#22c55e' // green
  }

  return (
    <div
      className="relative rounded-sm overflow-hidden"
      style={{ width, height, backgroundColor: 'var(--bg-tertiary)' }}
      title={`RMS: ${(level.rms * 100).toFixed(0)}% Peak: ${(level.peak * 100).toFixed(0)}%`}
    >
      {/* RMS bar */}
      <div
        className="absolute inset-y-0 left-0 rounded-sm transition-all duration-75"
        style={{
          width: `${rmsPercent * 100}%`,
          backgroundColor: getColor(rmsPercent)
        }}
      />
      {/* Peak indicator */}
      {peakPercent > 0.01 && (
        <div
          className="absolute inset-y-0 transition-all duration-100"
          style={{
            left: `${peakPercent * 100}%`,
            width: 2,
            backgroundColor: level.clipping ? '#ef4444' : 'rgba(255,255,255,0.6)'
          }}
        />
      )}
    </div>
  )
}
