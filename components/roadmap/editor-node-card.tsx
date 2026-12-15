'use client'

import { cn } from 'cn'
import { Plus } from 'lucide-react'
import type { CSSProperties } from 'react'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { NODE_HEIGHT, NODE_WIDTH } from '@/lib/roadmap/layout'
import type { Orientation, PositionedNode } from '@/lib/roadmap/types'

const handlePositions: Record<Orientation, string> = {
  up: 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2',
  down: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2',
  left: 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2',
  right: 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2',
}

export function EditorNodeCard({
  node,
  sides,
  disabled,
  addDisabled,
  onEdit,
  onAdd,
}: {
  node: PositionedNode
  sides: Orientation[]
  disabled: boolean
  addDisabled: boolean
  onEdit: () => void
  onAdd: (side: Orientation) => void
}) {
  return (
    <article
      data-editor-node={node.id}
      className="group absolute rounded-lg border bg-card text-card-foreground shadow-xs"
      style={
        {
          '--roadmap-node-x': `${node.x}px`,
          '--roadmap-node-y': `${node.y}px`,
          left: 'calc(var(--roadmap-node-x) * var(--roadmap-scale-x))',
          top: 'calc(var(--roadmap-node-y) * var(--roadmap-scale-y))',
          width: `calc(${NODE_WIDTH}px * var(--roadmap-scale-x))`,
          height: `calc(${NODE_HEIGHT}px * var(--roadmap-scale-y))`,
        } as CSSProperties
      }
    >
      <h2 className="size-full min-w-0 text-lg leading-tight font-medium wrap-anywhere">
        <button
          type="button"
          disabled={disabled}
          aria-label={`Edit topic: ${node.title}`}
          title={`Edit topic: ${node.title}`}
          onClick={onEdit}
          className="flex size-full cursor-pointer items-center justify-center rounded-lg px-6 py-1 text-center outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <span className="line-clamp-2 min-w-0 max-w-full">{node.title}</span>
        </button>
      </h2>
      {sides.map((side) => (
        <span
          key={side}
          className={cn(
            'absolute z-10 size-8 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100',
            handlePositions[side],
          )}
        >
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={disabled || addDisabled}
                  aria-label={`Add topic ${side} of ${node.title}`}
                  onClick={() => onAdd(side)}
                  className="size-8 rounded-full"
                />
              }
            >
              <Plus />
            </TooltipTrigger>
            <TooltipContent>Add topic</TooltipContent>
          </Tooltip>
        </span>
      ))}
    </article>
  )
}
