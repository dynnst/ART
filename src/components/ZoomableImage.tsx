import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'

interface ZoomableImageProps {
  src: string
  alt: string
  className?: string
  onInteractionChange?: (zoomed: boolean) => void
}

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.75

/**
 * Interactive image viewer supporting multi-step button zoom, mouse wheel zoom,
 * click-to-cycle zoom, and pointer drag panning when zoomed in.
 */
export function ZoomableImage({
  src,
  alt,
  className = '',
  onInteractionChange,
}: ZoomableImageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)

  const dragStateRef = useRef<{
    active: boolean
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  })

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [src])

  useEffect(() => {
    onInteractionChange?.(zoom > 1)
  }, [zoom, onInteractionChange])

  const clampPan = (nextX: number, nextY: number, targetZoom: number) => {
    if (targetZoom <= 1 || !containerRef.current) {
      return { x: 0, y: 0 }
    }
    const { clientWidth, clientHeight } = containerRef.current
    const maxX = ((targetZoom - 1) * clientWidth) / 2
    const maxY = ((targetZoom - 1) * clientHeight) / 2
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    }
  }

  const applyZoom = (nextZoomRaw: number) => {
    const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoomRaw.toFixed(2))))
    setZoom(clampedZoom)
    setPan((prev) => clampPan(prev.x, prev.y, clampedZoom))
  }

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.35 : -0.35
    applyZoom(zoom + delta)
  }

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    }
    if (zoom > 1) {
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragging(true)
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    const dx = e.clientX - state.startX
    const dy = e.clientY - state.startY
    if (Math.hypot(dx, dy) > 4) {
      state.moved = true
    }
    if (zoom > 1) {
      setPan(clampPan(state.originX + dx, state.originY + dy, zoom))
    }
  }

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    state.active = false
    setDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (!state.moved) {
      if (zoom < 1.7) applyZoom(1.75)
      else if (zoom < 2.6) applyZoom(2.75)
      else applyZoom(1)
    }
  }

  return (
    <div className={`relative flex h-full w-full flex-col items-center justify-center ${className}`}>
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex h-full w-full select-none items-center justify-center overflow-hidden rounded-lg ${
          zoom > 1
            ? dragging
              ? 'touch-none cursor-grabbing'
              : 'touch-none cursor-grab'
            : 'cursor-zoom-in'
        }`}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          className={`max-h-[58vh] w-auto max-w-full rounded-lg object-contain lg:max-h-[72vh] ${
            dragging ? '' : 'transition-transform duration-200 ease-out'
          }`}
        />
      </div>

      {/* Zoom control bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2 py-1 text-xs font-medium text-white shadow-lg backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => applyZoom(zoom - ZOOM_STEP)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Uzaklaştır"
          title="Uzaklaştır"
          className="rounded-full p-1.5 transition-colors hover:bg-white/15 disabled:opacity-35"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[3.2rem] text-center text-[11px] tabular-nums text-stone-200">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => applyZoom(zoom + ZOOM_STEP)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Yakınlaştır"
          title="Yakınlaştır"
          className="rounded-full p-1.5 transition-colors hover:bg-white/15 disabled:opacity-35"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        {zoom > 1 && (
          <button
            type="button"
            onClick={() => applyZoom(1)}
            aria-label="Sıfırla"
            title="Görseli sıfırla (100%)"
            className="ml-0.5 inline-flex items-center gap-1 rounded-full border-l border-white/15 pl-2 pr-1.5 py-1 text-[11px] text-stone-200 transition-colors hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Sıfırla
          </button>
        )}
      </div>

      {zoom > 1 && (
        <div className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-black/65 px-2.5 py-1 text-[11px] text-stone-200 backdrop-blur-sm lg:right-3">
          Sürükleyerek gezinebilirsiniz
        </div>
      )}
    </div>
  )
}
