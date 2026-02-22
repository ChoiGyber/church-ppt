import { useRef, useEffect, useState } from 'react'
import { Stage, Layer, Rect, Text, Image as KonvaImage, Circle, RegularPolygon, Transformer } from 'react-konva'
import { useSlideStore } from '@/stores/slideStore'
import type { SlideElement } from '@/types'
import Konva from 'konva'

const CANVAS_WIDTH = 1920
const CANVAS_HEIGHT = 1080

interface SlideCanvasProps {
  scale?: number
  interactive?: boolean
}

export function SlideCanvas({ scale = 0.5, interactive = true }: SlideCanvasProps) {
  const {
    slides, currentSlideIndex, selectedElementId,
    selectElement, updateElement
  } = useSlideStore()
  const transformerRef = useRef<Konva.Transformer>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const layerRef = useRef<Konva.Layer>(null)

  const currentSlide = slides[currentSlideIndex]
  if (!currentSlide) return null

  const stageWidth = CANVAS_WIDTH * scale
  const stageHeight = CANVAS_HEIGHT * scale

  useEffect(() => {
    if (!interactive) return
    const transformer = transformerRef.current
    const layer = layerRef.current
    if (!transformer || !layer) return

    if (selectedElementId) {
      const node = layer.findOne(`#${selectedElementId}`)
      if (node) {
        transformer.nodes([node])
        transformer.getLayer()?.batchDraw()
      }
    } else {
      transformer.nodes([])
      transformer.getLayer()?.batchDraw()
    }
  }, [selectedElementId, interactive])

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!interactive) return
    if (e.target === e.target.getStage() || e.target.name() === 'background') {
      selectElement(null)
    }
  }

  const handleDragEnd = (id: string, e: Konva.KonvaEventObject<DragEvent>) => {
    if (!interactive) return
    updateElement(id, {
      x: e.target.x() / scale,
      y: e.target.y() / scale
    })
  }

  const handleTransformEnd = (id: string, e: Konva.KonvaEventObject<Event>) => {
    if (!interactive) return
    const node = e.target
    updateElement(id, {
      x: node.x() / scale,
      y: node.y() / scale,
      width: Math.max(5, node.width() * node.scaleX()) / scale,
      height: Math.max(5, node.height() * node.scaleY()) / scale,
      rotation: node.rotation()
    })
    node.scaleX(1)
    node.scaleY(1)
  }

  const renderElement = (el: SlideElement) => {
    const commonProps = {
      id: el.id,
      key: el.id,
      x: el.x * scale,
      y: el.y * scale,
      width: el.width * scale,
      height: el.height * scale,
      rotation: el.rotation,
      draggable: interactive,
      onClick: () => interactive && selectElement(el.id),
      onTap: () => interactive && selectElement(el.id),
      onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => handleDragEnd(el.id, e),
      onTransformEnd: (e: Konva.KonvaEventObject<Event>) => handleTransformEnd(el.id, e),
      opacity: el.opacity ?? 1
    }

    switch (el.type) {
      case 'text':
        return (
          <Text
            {...commonProps}
            text={el.text || '텍스트'}
            fontSize={(el.fontSize || 32) * scale}
            fontFamily={el.fontFamily || '맑은 고딕'}
            fontStyle={el.fontStyle || 'normal'}
            fill={el.fill || '#ffffff'}
            align={el.align || 'center'}
            verticalAlign="middle"
            stroke={el.strokeColor}
            strokeWidth={el.strokeWidth ? el.strokeWidth * scale : 0}
          />
        )

      case 'shape':
        if (el.shapeType === 'circle') {
          return (
            <Circle
              {...commonProps}
              x={(el.x + el.width / 2) * scale}
              y={(el.y + el.height / 2) * scale}
              radius={Math.min(el.width, el.height) * scale / 2}
              fill={el.shapeFill || '#6c63ff'}
              stroke={el.shapeStroke || '#ffffff'}
              strokeWidth={(el.shapeStrokeWidth || 0) * scale}
            />
          )
        }
        if (el.shapeType === 'triangle') {
          return (
            <RegularPolygon
              {...commonProps}
              x={(el.x + el.width / 2) * scale}
              y={(el.y + el.height / 2) * scale}
              sides={3}
              radius={Math.min(el.width, el.height) * scale / 2}
              fill={el.shapeFill || '#6c63ff'}
              stroke={el.shapeStroke || '#ffffff'}
              strokeWidth={(el.shapeStrokeWidth || 0) * scale}
            />
          )
        }
        return (
          <Rect
            {...commonProps}
            fill={el.shapeFill || '#6c63ff'}
            stroke={el.shapeStroke || '#ffffff'}
            strokeWidth={(el.shapeStrokeWidth || 0) * scale}
            cornerRadius={4 * scale}
          />
        )

      case 'image':
        return <ImageElement key={el.id} element={el} scale={scale} commonProps={commonProps} />

      default:
        return null
    }
  }

  return (
    <div
      className="flex items-center justify-center bg-[var(--bg-primary)]"
      style={{ width: stageWidth, height: stageHeight }}
    >
      <Stage
        ref={stageRef}
        width={stageWidth}
        height={stageHeight}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <Layer ref={layerRef}>
          {/* Background */}
          {currentSlide.background.type === 'color' && (
            <Rect
              name="background"
              x={0}
              y={0}
              width={stageWidth}
              height={stageHeight}
              fill={currentSlide.background.value}
            />
          )}
          {currentSlide.background.type === 'image' && (
            <BackgroundImage
              src={currentSlide.background.value}
              width={stageWidth}
              height={stageHeight}
            />
          )}
          {currentSlide.background.type !== 'image' && currentSlide.background.type !== 'color' && (
            <Rect
              name="background"
              x={0}
              y={0}
              width={stageWidth}
              height={stageHeight}
              fill="#000000"
            />
          )}

          {/* Elements */}
          {currentSlide.elements.map(renderElement)}

          {/* Transformer */}
          {interactive && <Transformer ref={transformerRef} />}
        </Layer>
      </Stage>
    </div>
  )
}

// Helper component for loading images
function ImageElement({
  element,
  scale,
  commonProps
}: {
  element: SlideElement
  scale: number
  commonProps: any
}) {
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!element.src) return
    const img = new window.Image()
    img.src = element.src
    img.onload = () => {
      imageRef.current = img
      setImage(img)
    }
  }, [element.src])

  if (!image) return null

  return <KonvaImage {...commonProps} image={image} />
}

function BackgroundImage({ src, width, height }: { src: string; width: number; height: number }) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    const img = new window.Image()
    img.src = src
    img.onload = () => setImage(img)
  }, [src])

  if (!image) return <Rect name="background" x={0} y={0} width={width} height={height} fill="#000" />
  return <KonvaImage name="background" image={image} x={0} y={0} width={width} height={height} />
}
