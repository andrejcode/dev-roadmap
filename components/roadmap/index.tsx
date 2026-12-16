'use client'

import { CircleAlert, Play, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

import { RoadmapCanvas } from '@/components/roadmap/roadmap-canvas'
import { RoadmapHeader } from '@/components/roadmap/roadmap-header'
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
  visibility,
  descriptionMetadata,
  headerActions,
}: {
  roadmap: RoadmapDefinition
  initialProgress?: LearningProgress
  canLearn?: boolean
  signedIn?: boolean
  visibility?: string
  descriptionMetadata?: ReactNode
  headerActions?: ReactNode
}) {
  const learning = useLearningProgress(roadmap, initialProgress, canLearn)
  const { progress, summary } = learning
  const [resetOpen, setResetOpen] = useState(false)

  return (
    <div className="flex min-h-112 min-w-0 flex-1 flex-col px-4 pb-2 sm:min-h-0 sm:px-6 sm:pb-6">
      <RoadmapHeader
        roadmap={roadmap}
        visibility={visibility}
        attribution={descriptionMetadata}
        actions={
          signedIn
            ? headerActions
            : !canLearn && (
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  href={`/sign-in?next=${encodeURIComponent(`/roadmaps/${roadmap.id}`)}`}
                >
                  Sign in to learn
                </Link>
              )
        }
      >
        {canLearn && (
          <div className="flex flex-wrap items-center gap-2 sm:pt-1">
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
                className="ml-auto max-sm:h-10"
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
                      aria-label="Reset progress"
                      className="ml-auto max-sm:size-10"
                      disabled={learning.pending}
                    />
                  }
                >
                  <RotateCcw data-icon="inline-start" />
                  <span className="max-sm:hidden">Reset progress</span>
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
        {canLearn && (
          <Progress
            value={summary.percentage}
            aria-label="Roadmap completion"
          />
        )}
        {progress.started && (
          <p
            className="text-xs text-muted-foreground max-sm:group-data-[collapsed=true]/header:hidden"
            aria-live="polite"
          >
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
      </RoadmapHeader>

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
