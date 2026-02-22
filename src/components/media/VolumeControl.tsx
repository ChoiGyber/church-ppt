import { Volume2, VolumeX, Volume1 } from 'lucide-react'

interface VolumeControlProps {
  gain: number
  onChange: (gain: number) => void
}

export function VolumeControl({ gain, onChange }: VolumeControlProps) {
  const Icon = gain === 0 ? VolumeX : gain < 1 ? Volume1 : Volume2

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => onChange(gain === 0 ? 1 : 0)}
        className="p-0.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title={gain === 0 ? '음소거 해제' : '음소거'}
      >
        <Icon size={14} className="text-[var(--text-secondary)]" />
      </button>
      <input
        type="range"
        min="0"
        max="200"
        value={gain * 100}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-16 h-1 accent-[var(--accent)]"
        title={`볼륨: ${Math.round(gain * 100)}%`}
      />
    </div>
  )
}
