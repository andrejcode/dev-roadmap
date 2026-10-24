'use client'

import { useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'

import { RoadmapCanvas } from '@/components/roadmap/roadmap-canvas'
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
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { STATUS_LABELS } from '@/lib/roadmap/progress'
import type { RoadmapDefinition } from '@/lib/roadmap/types'
import { useLearningProgress } from '@/lib/roadmap/use-learning-progress'

export function Roadmap({ roadmap }: { roadmap: RoadmapDefinition }) {
  const learning = useLearningProgress(roadmap)
  const { progress, summary } = learning
  const [resetOpen, setResetOpen] = useState(false)

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col px-4 pb-4 sm:px-6 sm:pb-6">
      <div
        data-roadmap-chrome
        className="flex shrink-0 flex-col gap-2 py-4 sm:py-6"
      >
        <h1
          id={`${roadmap.id}-title`}
          className="font-heading text-2xl font-semibold"
        >
          {roadmap.title}
        </h1>
        <p className="text-sm text-muted-foreground">{roadmap.description}</p>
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
            <Button size="sm" onClick={learning.start}>
              <Play data-icon="inline-start" />
              Start learning
            </Button>
          ) : (
            <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
              <AlertDialogTrigger render={<Button variant="ghost" size="sm" />}>
                <RotateCcw data-icon="inline-start" />
                Reset progress
              </AlertDialogTrigger>
              <AlertDialogContent className="max-h-[calc(100svh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset roadmap progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    All topics in {roadmap.title} will return to Not started,
                    and the roadmap will no longer be started or completed. This
                    cannot be undone.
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
        <Progress value={summary.percentage} aria-label="Roadmap completion" />
        {progress.started && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {summary.completed} of {roadmap.nodes.length} topics completed
            {' · '}
            {summary.requiredCompleted} of {summary.requiredTotal} required
          </p>
        )}
        {learning.storageUnavailable && (
          <p role="alert" className="text-sm text-destructive">
            Browser storage is unavailable. Progress is only saved for this
            session.
          </p>
        )}
      </div>

      <RoadmapCanvas
        roadmap={roadmap}
        progress={progress}
        onNodeOpen={learning.openNode}
        onNodeStatusChange={learning.setNodeStatus}
      />
    </div>
  )
}
