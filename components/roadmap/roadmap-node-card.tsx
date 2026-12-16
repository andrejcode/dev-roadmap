'use client'

import { Check, Circle, Clock3, RotateCcw, SkipForward } from 'lucide-react'
import { useState, type CSSProperties } from 'react'

import { TopicContent } from '@/components/roadmap/topic-content'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { NODE_HEIGHT, NODE_WIDTH } from '@/lib/roadmap/layout'
import { STATUS_LABELS, type NodeStatus } from '@/lib/roadmap/progress'
import type { PositionedNode } from '@/lib/roadmap/types'

const STATUS_ICONS = {
  'not-started': Circle,
  'in-progress': Clock3,
  completed: Check,
  skipped: SkipForward,
}

export function RoadmapNodeCard({
  node,
  started,
  status,
  onOpen,
  onStatusChange,
  disabled = false,
}: {
  node: PositionedNode
  started: boolean
  status: NodeStatus
  onOpen: () => void
  onStatusChange: (status: NodeStatus) => void
  disabled?: boolean
}) {
  const [pendingStatus, setPendingStatus] = useState<NodeStatus | null>(null)
  const StatusIcon = STATUS_ICONS[status]

  function changeStatus(next: NodeStatus) {
    if (next === 'not-started' || status === 'completed') {
      setPendingStatus(next)
    } else {
      onStatusChange(next)
    }
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (open) {
          onOpen()
        }
      }}
    >
      <article
        data-node-status={status}
        className="absolute rounded-lg border bg-card text-card-foreground shadow-xs select-none"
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
        <h2 className="size-full min-w-0 text-[13px] leading-tight font-medium wrap-anywhere min-[22.5rem]:text-sm sm:text-lg">
          <SheetTrigger
            disabled={disabled}
            title={`${node.title}: ${STATUS_LABELS[status]}`}
            aria-label={node.title}
            className="relative flex size-full scroll-m-3 cursor-pointer items-center justify-center rounded-lg px-1.5 py-1 text-center transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-6 sm:py-2"
          >
            <span className="line-clamp-2 min-w-0 max-w-full">
              {node.title}
            </span>
            <Badge
              variant={status === 'completed' ? 'default' : 'secondary'}
              className="absolute top-0 right-0 size-5 translate-x-1/2 -translate-y-1/2 p-0"
              aria-hidden="true"
            >
              <StatusIcon />
            </Badge>
          </SheetTrigger>
        </h2>
      </article>
      <SheetContent
        side="right"
        className="overflow-y-auto motion-reduce:transition-none data-[side=right]:w-full data-[side=right]:sm:max-w-none data-[side=right]:lg:w-md"
      >
        <SheetHeader className="gap-3 px-6 pt-6 pr-14 wrap-anywhere">
          <SheetTitle>{node.title}</SheetTitle>
          <SheetDescription>{node.description}</SheetDescription>
        </SheetHeader>
        {started && (
          <div className="flex flex-col gap-3 px-6 pb-2">
            <div aria-live="polite">
              <Badge variant={status === 'completed' ? 'default' : 'secondary'}>
                <StatusIcon data-icon="inline-start" />
                {STATUS_LABELS[status]}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {status !== 'completed' && (
                <Button size="sm" onClick={() => changeStatus('completed')}>
                  <Check data-icon="inline-start" />
                  Mark completed
                </Button>
              )}
              {status !== 'skipped' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => changeStatus('skipped')}
                >
                  <SkipForward data-icon="inline-start" />
                  Skip topic
                </Button>
              )}
              {(status === 'completed' ||
                status === 'skipped' ||
                status === 'not-started') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => changeStatus('in-progress')}
                >
                  <Clock3 data-icon="inline-start" />
                  {status === 'not-started'
                    ? 'Resume topic'
                    : 'Mark not completed'}
                </Button>
              )}
              {status !== 'not-started' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => changeStatus('not-started')}
                >
                  <RotateCcw data-icon="inline-start" />
                  Reset topic
                </Button>
              )}
            </div>
          </div>
        )}
        <AlertDialog
          open={pendingStatus !== null}
          onOpenChange={(open) => {
            if (!open) {
              setPendingStatus(null)
            }
          }}
        >
          <AlertDialogContent className="max-h-[calc(100svh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>Change topic progress?</AlertDialogTitle>
              <AlertDialogDescription>
                {node.title} will be marked{' '}
                {pendingStatus
                  ? STATUS_LABELS[pendingStatus].toLowerCase()
                  : ''}
                . Its current status will be replaced and roadmap completion
                will be recalculated.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (pendingStatus) {
                    onStatusChange(pendingStatus)
                  }
                  setPendingStatus(null)
                }}
              >
                Confirm change
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {node.content && <TopicContent content={node.content} />}
      </SheetContent>
    </Sheet>
  )
}
