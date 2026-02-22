import { useState, useEffect } from 'react'
import { BiblePanel } from '../bible/BiblePanel'
import { SlideEditorPanel } from '../slide-editor/SlideEditorPanel'
import { HymnPanel } from '../hymn/HymnPanel'
import { RecordingPanel } from '../recording/RecordingPanel'
import { ProjectionPreview } from '../projection/ProjectionPreview'
import { useProjectionStore } from '@/stores/projectionStore'
import { useBibleStore } from '@/stores/bibleStore'
import { BookOpen, Presentation, Music, Video } from 'lucide-react'

type TabId = 'bible' | 'slide' | 'hymn' | 'recording'

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'bible', label: '성경', icon: BookOpen },
  { id: 'slide', label: '슬라이드', icon: Presentation },
  { id: 'hymn', label: '찬송가', icon: Music },
  { id: 'recording', label: '녹화', icon: Video }
]

export function MainLayout() {
  const [activeTab, setActiveTab] = useState<TabId>('bible')

  // Load saved settings on mount
  useEffect(() => {
    useBibleStore.getState().loadSavedSettings()
  }, [])

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Skip if user is typing in an input/textarea
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return
      }

      const store = useProjectionStore.getState()

      switch (e.key) {
        case 'Escape':
          e.preventDefault()
          store.clearProjection()
          break
        case 'F5':
          e.preventDefault()
          store.setLive(!store.isLive)
          break
        case 'ArrowRight':
          e.preventDefault()
          store.next()
          break
        case 'ArrowLeft':
          e.preventDefault()
          store.prev()
          break
        case ' ':
          e.preventDefault()
          store.next()
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex flex-col h-screen">
      {/* Tab Bar */}
      <div className="flex items-center bg-[var(--bg-secondary)] border-b border-[var(--border)]">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--bg-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          )
        })}
        <div className="flex-1" />
        <div className="px-3 text-xs text-[var(--text-secondary)]">
          교회 프레젠테이션
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <div className={activeTab === 'bible' ? 'h-full' : 'hidden'}>
          <BiblePanel />
        </div>
        <div className={activeTab === 'slide' ? 'h-full' : 'hidden'}>
          <SlideEditorPanel />
        </div>
        <div className={activeTab === 'hymn' ? 'h-full' : 'hidden'}>
          <HymnPanel />
        </div>
        <div className={activeTab === 'recording' ? 'h-full' : 'hidden'}>
          <RecordingPanel />
        </div>
      </div>

      {/* Projection Preview */}
      <ProjectionPreview />
    </div>
  )
}
