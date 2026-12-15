'use client'

import { CircleAlert, Play, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

import { RoadmapCanvas } from '@/components/roadmap/roadmap-canvas'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  EMPTY_PROGRESS,
  STATUS_LABELS,
  type LearningProgress,
} from '@/lib/roadmap/progress'
import type { RoadmapDefinition } from '@/lib/roadmap/types'
import { useLearningProgress } from '@/lib/roadmap/use-learning-progress'

export function Roadmap({
  roadmap,
  initialProgress = EMPTY_PROGRESS,
  canLearn = false,
  signedIn = false,
  titleMetadata,
  descriptionMetadata,
  headerActions,
}: {
  roadmap: RoadmapDefinition
  initialProgress?: LearningProgress
  canLearn?: boolean
  signedIn?: boolean
  titleMetadata?: ReactNode
  descriptionMetadata?: ReactNode
  headerActions?: ReactNode
}) {
  const learning = useLearningProgress(roadmap, initialProgress, canLearn)
  const { progress, summary } = learning
  const [resetOpen, setResetOpen] = useState(false)

  return (
    <div className="flex min-h-112 min-w-0 flex-1 flex-col px-4 pb-4 sm:min-h-0 sm:px-6 sm:pb-6">
      <div
        data-roadmap-chrome
        className="flex shrink-0 flex-col gap-2 py-4 sm:py-6"
      >
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
              <h1
                id={`${roadmap.id}-title`}
                className="min-w-0 wrap-break-word font-heading text-2xl font-semibold"
              >
                {roadmap.title}
              </h1>
              {titleMetadata}
            </div>
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="min-w-0 wrap-break-word text-sm text-muted-foreground">
                {roadmap.description}
              </p>
              {descriptionMetadata}
            </div>
          </div>
          {headerActions && (
            <div className="min-w-0 lg:flex lg:max-w-80 lg:shrink-0 lg:justify-end">
              {headerActions}
            </div>
          )}
        </div>
        {canLearn && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Badge
              variant={summary.status === 'completed' ? 'default' : 'secondary'}
            >
              {STATUS_LABELS[summary.status]}
            </Badge>
            {progress.started && (
              <span className="text-sm tabular-nums" aria-live="polite">
                {summary.percentage}% completed
              </span>
            )}
            {!progress.started ? (
              <Button
                size="sm"
                onClick={learning.start}
                disabled={learning.pending}
              >
                <Play data-icon="inline-start" />
                Start learning
              </Button>
            ) : (
              <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={learning.pending}
                    />
                  }
                >
                  <RotateCcw data-icon="inline-start" />
                  Reset progress
                </AlertDialogTrigger>
                <AlertDialogContent className="max-h-[calc(100svh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Reset roadmap progress?</AlertDialogTitle>
                    <AlertDialogDescription>
                      All topics in {roadmap.title} will return to Not started,
                      and the roadmap will no longer be started or completed.
                      This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => {
                        learning.reset()
                        setResetOpen(false)
                      }}
                    >
                      Reset roadmap
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        )}
        {!canLearn && !signedIn && (
          <Link
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'w-fit',
            })}
            href={`/sign-in?next=${encodeURIComponent(`/roadmaps/${roadmap.id}`)}`}
          >
            Sign in to learn
          </Link>
        )}
        {canLearn && (
          <Progress
            value={summary.percentage}
            aria-label="Roadmap completion"
          />
        )}
        {progress.started && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {summary.completed} of {roadmap.nodes.length} topics completed
            {' · '}
            {summary.requiredCompleted} of {summary.requiredTotal} required
          </p>
        )}
        {learning.pending && (
          <p role="status" className="text-xs text-muted-foreground">
            Saving progress...
          </p>
        )}
        {learning.error && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{learning.error}</AlertDescription>
          </Alert>
        )}
      </div>

      <RoadmapCanvas
        roadmap={roadmap}
        progress={progress}
        pending={learning.pending}
        onNodeOpen={learning.openNode}
        onNodeStatusChange={learning.setNodeStatus}
      />
    </div>
  )
}
