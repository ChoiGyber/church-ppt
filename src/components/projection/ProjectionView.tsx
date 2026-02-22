import { useState, useEffect, useRef, useCallback } from 'react'
import type { ProjectionContent, BibleVerse, BibleProjectionSettings, HymnSlide, Slide } from '@/types'

const FADE_DURATION = 300

export function ProjectionView() {
  const [displayContent, setDisplayContent] = useState<ProjectionContent>({ type: 'clear' })
  const [opacity, setOpacity] = useState(1)
  const videoRef = useRef<HTMLVideoElement>(null)
  const liveVideoRef = useRef<HTMLVideoElement>(null)
  const pendingContentRef = useRef<ProjectionContent | null>(null)
  const [liveVideoActive, setLiveVideoActive] = useState(false)

  const applyContent = useCallback((newContent: ProjectionContent) => {
    // Fade out
    setOpacity(0)
    pendingContentRef.current = newContent

    setTimeout(() => {
      // Swap content while invisible, then fade in
      setDisplayContent(pendingContentRef.current!)
      pendingContentRef.current = null
      // Use rAF to ensure the DOM has updated before fading in
      requestAnimationFrame(() => {
        setOpacity(1)
      })
    }, FADE_DURATION)
  }, [])

  useEffect(() => {
    window.electronAPI.onProjectionContent((newContent) => {
      applyContent(newContent)
    })
  }, [applyContent])

  // Listen for media device changes from editor window
  useEffect(() => {
    window.electronAPI.onProjectionMediaDevice(async (deviceId) => {
      if (liveVideoRef.current) {
        // Stop existing stream
        const existing = liveVideoRef.current.srcObject as MediaStream | null
        if (existing) {
          existing.getTracks().forEach((t) => t.stop())
          liveVideoRef.current.srcObject = null
        }

        if (deviceId) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              video: { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
            })
            liveVideoRef.current!.srcObject = stream
            setLiveVideoActive(true)
          } catch (err) {
            console.error('Failed to start live video in projection:', err)
            setLiveVideoActive(false)
          }
        } else {
          setLiveVideoActive(false)
        }
      }
    })
  }, [])

  return (
    <div className="w-screen h-screen bg-black relative overflow-hidden">
      {/* Live Video Background Layer (behind all content) */}
      <video
        ref={liveVideoRef}
        autoPlay
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ display: liveVideoActive ? 'block' : 'none' }}
      />

      <div
        className="absolute inset-0"
        style={{
          opacity,
          transition: `opacity ${FADE_DURATION}ms ease-in-out`
        }}
      >
        {/* Bible Image Background */}
        {displayContent.type === 'bible' && displayContent.bibleSettings?.backgroundType === 'image' && displayContent.bibleSettings.backgroundValue && (
          <img
            src={displayContent.bibleSettings.backgroundValue}
            className="absolute inset-0 w-full h-full object-cover"
            alt=""
          />
        )}

        {/* Video Background */}
        {displayContent.videoSrc && (
          <video
            ref={videoRef}
            src={displayContent.videoSrc}
            autoPlay
            loop
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Content Overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          {displayContent.type === 'bible' && displayContent.bibleVerses && (
            <BibleProjection verses={displayContent.bibleVerses} version={displayContent.bibleVersion} settings={displayContent.bibleSettings} />
          )}

          {displayContent.type === 'slide' && displayContent.slide && (
            <SlideProjection slide={displayContent.slide} />
          )}

          {displayContent.type === 'hymn' && displayContent.hymnSlide && (
            <HymnProjection hymnSlide={displayContent.hymnSlide} />
          )}

          {displayContent.type === 'clear' && (
            <div /> // Black screen
          )}
        </div>
      </div>
    </div>
  )
}

function BibleProjection({ verses, version, settings }: { verses: BibleVerse[]; version?: string; settings?: BibleProjectionSettings }) {
  const fontSize = settings?.fontSize || 40
  const fontColor = settings?.fontColor || '#FFFFFF'
  const refFontSize = Math.max(fontSize * 0.5, 16)

  return (
    <div className="max-w-[80%] text-center">
      {verses.map((verse, i) => (
        <div key={i} className="mb-4">
          <p
            className="leading-relaxed font-medium"
            style={{
              fontSize: `${fontSize}px`,
              color: fontColor,
              textShadow: '2px 2px 8px rgba(0,0,0,0.8)'
            }}
          >
            {verse.text}
          </p>
          <p
            className="mt-2"
            style={{
              fontSize: `${refFontSize}px`,
              color: fontColor,
              opacity: 0.7,
              textShadow: '1px 1px 4px rgba(0,0,0,0.8)'
            }}
          >
            {verse.bookName} {verse.chapter}:{verse.verse}
            {version ? ` (${version})` : ''}
          </p>
        </div>
      ))}
    </div>
  )
}

function SlideProjection({ slide }: { slide: Slide }) {
  return (
    <div className="w-full h-full relative">
      {/* Background */}
      {slide.background.type === 'color' && (
        <div className="absolute inset-0" style={{ backgroundColor: slide.background.value }} />
      )}
      {slide.background.type === 'image' && (
        <img src={slide.background.value} className="absolute inset-0 w-full h-full object-cover" alt="" />
      )}

      {/* Elements */}
      {slide.elements.map((el) => {
        // Scale from 1920x1080 to viewport
        const scaleX = window.innerWidth / 1920
        const scaleY = window.innerHeight / 1080

        if (el.type === 'text') {
          return (
            <div
              key={el.id}
              className="absolute whitespace-pre-wrap"
              style={{
                left: el.x * scaleX,
                top: el.y * scaleY,
                width: el.width * scaleX,
                height: el.height * scaleY,
                fontSize: (el.fontSize || 32) * scaleX,
                fontFamily: el.fontFamily || '맑은 고딕',
                fontStyle: el.fontStyle?.includes('italic') ? 'italic' : 'normal',
                fontWeight: el.fontStyle?.includes('bold') ? 'bold' : 'normal',
                color: el.fill || '#ffffff',
                textAlign: el.align || 'center',
                display: 'flex',
                alignItems: 'center',
                justifyContent: el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
                transform: `rotate(${el.rotation || 0}deg)`,
                opacity: el.opacity ?? 1,
                textShadow: el.strokeColor ? `0 0 ${el.strokeWidth || 2}px ${el.strokeColor}` : undefined
              }}
            >
              {el.text}
            </div>
          )
        }

        if (el.type === 'image' && el.src) {
          return (
            <img
              key={el.id}
              src={el.src}
              className="absolute object-contain"
              style={{
                left: el.x * scaleX,
                top: el.y * scaleY,
                width: el.width * scaleX,
                height: el.height * scaleY,
                transform: `rotate(${el.rotation || 0}deg)`,
                opacity: el.opacity ?? 1
              }}
              alt=""
            />
          )
        }

        if (el.type === 'shape') {
          return (
            <div
              key={el.id}
              className="absolute"
              style={{
                left: el.x * scaleX,
                top: el.y * scaleY,
                width: el.width * scaleX,
                height: el.height * scaleY,
                backgroundColor: el.shapeFill || '#6c63ff',
                border: el.shapeStrokeWidth ? `${el.shapeStrokeWidth * scaleX}px solid ${el.shapeStroke || '#fff'}` : undefined,
                borderRadius: el.shapeType === 'circle' ? '50%' : undefined,
                transform: `rotate(${el.rotation || 0}deg)`,
                opacity: el.opacity ?? 1
              }}
            />
          )
        }

        return null
      })}
    </div>
  )
}

function HymnProjection({ hymnSlide }: { hymnSlide: HymnSlide }) {
  return (
    <div
      className="w-full h-full relative"
      style={{ backgroundColor: hymnSlide.backgroundImage ? undefined : (hymnSlide.backgroundColor || '#FFFFFF') }}
    >
      {/* Background */}
      {hymnSlide.backgroundImage && (
        <img src={hymnSlide.backgroundImage} className="absolute inset-0 w-full h-full object-cover" alt="" />
      )}

      {/* Elements - render at native slide resolution, scaled via CSS transform */}
      {(() => {
        const sldW = hymnSlide.slideWidth || 960
        const sldH = hymnSlide.slideHeight || 540
        const scaleX = window.innerWidth / sldW
        const scaleY = window.innerHeight / sldH
        return (
          <div
            style={{
              width: sldW,
              height: sldH,
              transform: `scale(${scaleX}, ${scaleY})`,
              transformOrigin: 'top left',
              position: 'absolute',
              top: 0,
              left: 0
            }}
          >
            {hymnSlide.elements.map((el, i) => {
              if (el.type === 'image' && el.src) {
                return (
                  <img
                    key={i}
                    src={el.src}
                    className="absolute"
                    style={{
                      left: el.x || 0,
                      top: el.y || 0,
                      width: el.width || 200,
                      height: el.height || 200,
                      objectFit: 'contain'
                    }}
                    alt=""
                  />
                )
              }

              if (el.type === 'text' && el.text) {
                return (
                  <div
                    key={i}
                    className="absolute whitespace-pre-wrap"
                    style={{
                      left: el.x || 0,
                      top: el.y || 0,
                      width: el.width || 800,
                      fontSize: el.fontSize || 36,
                      fontFamily: el.fontFamily || '맑은 고딕',
                      color: el.color || '#ffffff',
                      fontWeight: el.bold ? 'bold' : 'normal',
                      fontStyle: el.italic ? 'italic' : 'normal',
                      textAlign: (el.align as any) || 'center',
                      textShadow: '2px 2px 8px rgba(0,0,0,0.8)'
                    }}
                  >
                    {el.text}
                  </div>
                )
              }

              return null
            })}
          </div>
        )
      })()}

      {/* Fallback: centered text */}
      {hymnSlide.elements.length === 0 && hymnSlide.texts.length > 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-4xl text-center leading-relaxed font-medium" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.8)' }}>
            {hymnSlide.texts.join('\n')}
          </div>
        </div>
      )}
    </div>
  )
}
