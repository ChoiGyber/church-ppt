import { useSlideStore } from '@/stores/slideStore'
import { Type, Image, Square, Circle, Triangle, Trash2, Film, Save, FolderOpen } from 'lucide-react'

interface SlideToolbarProps {
  onVideoBackground?: () => void
}

export function SlideToolbar({ onVideoBackground }: SlideToolbarProps) {
  const { addElement, removeElement, selectedElementId, setBackground, saveSlides, loadSlides } = useSlideStore()

  const handleAddText = () => {
    addElement({
      type: 'text',
      x: 100,
      y: 100,
      width: 600,
      height: 80,
      rotation: 0,
      text: '텍스트를 입력하세요',
      fontSize: 48,
      fontFamily: '맑은 고딕',
      fill: '#ffffff',
      align: 'center'
    })
  }

  const handleAddImage = async () => {
    const filePath = await window.electronAPI.file.selectImageFile()
    if (!filePath) return
    const dataUrl = await window.electronAPI.file.readFileAsDataUrl(filePath)
    addElement({
      type: 'image',
      x: 100,
      y: 100,
      width: 400,
      height: 300,
      rotation: 0,
      src: dataUrl
    })
  }

  const handleAddShape = (shapeType: 'rect' | 'circle' | 'triangle') => {
    addElement({
      type: 'shape',
      x: 200,
      y: 200,
      width: 200,
      height: 200,
      rotation: 0,
      shapeType,
      shapeFill: '#6c63ff',
      shapeStroke: '#ffffff',
      shapeStrokeWidth: 0
    })
  }

  const handleBackgroundColor = () => {
    const input = document.createElement('input')
    input.type = 'color'
    input.value = '#000000'
    input.onchange = () => {
      setBackground({ type: 'color', value: input.value })
    }
    input.click()
  }

  const handleBackgroundImage = async () => {
    const filePath = await window.electronAPI.file.selectImageFile()
    if (!filePath) return
    const dataUrl = await window.electronAPI.file.readFileAsDataUrl(filePath)
    setBackground({ type: 'image', value: dataUrl })
  }

  return (
    <div className="flex items-center gap-1 p-2 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
      <button
        onClick={handleAddText}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="텍스트 추가"
      >
        <Type size={14} /> 텍스트
      </button>
      <button
        onClick={handleAddImage}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="이미지 추가"
      >
        <Image size={14} /> 이미지
      </button>

      <div className="w-px h-5 bg-[var(--border)] mx-1" />

      <button
        onClick={() => handleAddShape('rect')}
        className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="사각형"
      >
        <Square size={14} />
      </button>
      <button
        onClick={() => handleAddShape('circle')}
        className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="원형"
      >
        <Circle size={14} />
      </button>
      <button
        onClick={() => handleAddShape('triangle')}
        className="p-1.5 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="삼각형"
      >
        <Triangle size={14} />
      </button>

      <div className="w-px h-5 bg-[var(--border)] mx-1" />

      <button
        onClick={handleBackgroundColor}
        className="px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="배경색"
      >
        배경색
      </button>
      <button
        onClick={handleBackgroundImage}
        className="px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="배경 이미지"
      >
        배경 이미지
      </button>
      <button
        onClick={onVideoBackground}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="영상 배경"
      >
        <Film size={14} /> 영상 배경
      </button>

      <div className="w-px h-5 bg-[var(--border)] mx-1" />

      <button
        onClick={saveSlides}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="슬라이드 저장"
      >
        <Save size={14} /> 저장
      </button>
      <button
        onClick={loadSlides}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--bg-tertiary)] transition-colors"
        title="슬라이드 불러오기"
      >
        <FolderOpen size={14} /> 불러오기
      </button>

      <div className="flex-1" />

      {selectedElementId && (
        <button
          onClick={() => removeElement(selectedElementId)}
          className="flex items-center gap-1 px-3 py-1.5 text-xs rounded hover:bg-[var(--danger)] hover:text-white transition-colors text-[var(--danger)]"
          title="삭제"
        >
          <Trash2 size={14} /> 삭제
        </button>
      )}
    </div>
  )
}
