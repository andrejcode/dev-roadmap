'use client'

import { cn } from 'cn'
import { Maximize, Minimize, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { EditorNodeCard } from '@/components/roadmap/editor-node-card'
import { RoadmapNodeCard } from '@/components/roadmap/roadmap-node-card'
import { Button } from '@/components/ui/button'
import { availableSides } from '@/lib/roadmap/editor'
import { getEdgePoints, layoutRoadmap } from '@/lib/roadmap/layout'
import type { LearningProgress, NodeStatus } from '@/lib/roadmap/progress'
import type { Orientation, RoadmapDefinition } from '@/lib/roadmap/types'

const MIN_ZOOM = 50
const MAX_ZOOM = 200
const ZOOM_STEP = 25

function viewportCenter(viewport: HTMLDivElement) {
  const bounds = viewport.getBoundingClientRect()
  return {
    x: bounds.left + viewport.clientLeft + viewport.clientWidth / 2,
    y: bounds.top + viewport.clientTop + viewport.clientHeight / 2,
  }
}

export function RoadmapCanvas({
  roadmap,
  progress,
  onNodeOpen,
  onNodeStatusChange,
  editor,
  pending = false,
}: {
  roadmap: RoadmapDefinition
  progress: LearningProgress
  onNodeOpen: (id: string) => void
  onNodeStatusChange: (id: string, status: NodeStatus) => void
  pending?: boolean
  editor?: {
    disabled: boolean
    addDisabled: boolean
    onEdit: (id: string) => void
    onAdd: (id: string, side: Orientation) => void
  }
}) {
  const [zoom, setZoom] = useState(100)
  const [maximized, setMaximized] = useState(false)
  const maximizeButtonRef = useRef<HTMLButtonElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<{ x: number; y: number } | null>(null)
  const layout = layoutRoadmap(roadmap)

  useEffect(() => {
    if (!maximized) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"]',
        )
      ) {
        return
      }

      event.preventDefault()
      setMaximized(false)
      maximizeButtonRef.current?.focus({ preventScroll: true })
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [maximized])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const canvas = canvasRef.current
    const anchor = anchorRef.current
    if (!viewport || !canvas || !anchor) {
      return
    }

    const bounds = canvas.getBoundingClientRect()
    const center = viewportCenter(viewport)
    viewport.scrollLeft += bounds.left + anchor.x * (zoom / 100) - center.x
    viewport.scrollTop += bounds.top + anchor.y * (zoom / 100) - center.y
    anchorRef.current = null
  }, [zoom])

  function changeZoom(value: number) {
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value))
    if (nextZoom === zoom) {
      return
    }

    const viewport = viewportRef.current
    const canvas = canvasRef.current
    if (viewport && canvas) {
      const bounds = canvas.getBoundingClientRect()
      const center = viewportCenter(viewport)
      anchorRef.current = {
        x: (center.x - bounds.left) / (zoom / 100),
        y: (center.y - bounds.top) / (zoom / 100),
      }
    }
    setZoom(nextZoom)
  }

  return (
    <div
      data-roadmap-maximized={maximized}
      className={cn(
        'flex min-h-48 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-background max-sm:min-h-72',
        maximized && 'absolute inset-0 z-10 rounded-none border-0',
      )}
    >
      <div
        role="group"
        aria-label="Roadmap zoom controls"
        className="flex shrink-0 items-center justify-center gap-1 border-b px-2 sm:justify-end sm:py-1"
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Zoom out"
          title="Zoom out"
          disabled={zoom === MIN_ZOOM}
          onClick={() => changeZoom(zoom - ZOOM_STEP)}
        >
          <ZoomOut />
        </Button>
        <output
          aria-label="Zoom level"
          aria-live="polite"
          className="w-14 shrink-0 text-center text-sm tabular-nums select-none"
        >
          {zoom}%
        </output>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Zoom in"
          title="Zoom in"
          disabled={zoom === MAX_ZOOM}
          onClick={() => changeZoom(zoom + ZOOM_STEP)}
        >
          <ZoomIn />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Reset zoom"
          title="Reset zoom"
          disabled={zoom === 100}
          onClick={() => changeZoom(100)}
        >
          <RotateCcw />
        </Button>
        <Button
          ref={maximizeButtonRef}
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={maximized ? 'Minimize roadmap' : 'Maximize roadmap'}
          title={maximized ? 'Minimize roadmap' : 'Maximize roadmap'}
          aria-pressed={maximized}
          onClick={() => setMaximized((current) => !current)}
        >
          {maximized ? <Minimize /> : <Maximize />}
        </Button>
      </div>

      <div
        ref={viewportRef}
        role="region"
        aria-label="Roadmap canvas"
        className="flex min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div
          ref={canvasRef}
          data-editing={Boolean(editor)}
          className="roadmap-canvas relative m-auto shrink-0"
          style={{
            width: `calc(${layout.width}px * var(--roadmap-scale-x))`,
            height: `calc(${layout.height}px * var(--roadmap-scale-y))`,
            zoom: zoom / 100,
          }}
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            preserveAspectRatio="none"
          >
            {layout.edges.map((edge) => (
              <line
                key={edge.id}
                {...getEdgePoints(edge)}
                data-connection-type={edge.type}
                className="stroke-muted-foreground"
                strokeDasharray={edge.type === 'optional' ? '7 7' : undefined}
                strokeLinecap="round"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {layout.nodes.map((node) =>
            editor ? (
              <EditorNodeCard
                key={node.id}
                node={node}
                sides={availableSides(roadmap, node.id)}
                disabled={editor.disabled}
                addDisabled={editor.addDisabled}
                onEdit={() => editor.onEdit(node.id)}
                onAdd={(side) => editor.onAdd(node.id, side)}
              />
            ) : (
              <RoadmapNodeCard
                key={node.id}
                node={node}
                started={progress.started}
                disabled={pending}
                status={progress.nodes[node.id] ?? 'not-started'}
                onOpen={() => onNodeOpen(node.id)}
                onStatusChange={(status) => onNodeStatusChange(node.id, status)}
              />
            ),
          )}
        </div>
      </div>
    </div>
  )
}
