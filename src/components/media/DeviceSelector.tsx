import type { MediaDeviceOption } from '@/types'

interface DeviceSelectorProps {
  devices: MediaDeviceOption[]
  selectedDeviceId: string | null
  onChange: (deviceId: string | null) => void
  placeholder?: string
}

export function DeviceSelector({ devices, selectedDeviceId, onChange, placeholder = '선택...' }: DeviceSelectorProps) {
  return (
    <select
      value={selectedDeviceId ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
      className="text-xs bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border)] rounded px-1.5 py-0.5 max-w-[140px]"
    >
      <option value="">{placeholder}</option>
      {devices.map((d) => (
        <option key={d.deviceId} value={d.deviceId}>
          {d.label}
        </option>
      ))}
    </select>
  )
}
