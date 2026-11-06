'use client'

import { useRef, useState } from 'react'

import {
  EMPTY_PROGRESS,
  summarizeProgress,
  type LearningProgress,
  type NodeStatus,
} from './progress'
import type { ProgressCommand } from './service'
import type { RoadmapDefinition } from './types'

export function useLearningProgress(
  roadmap: RoadmapDefinition,
  initialProgress: LearningProgress = EMPTY_PROGRESS,
  canLearn = false,
) {
  const [progress, setProgress] = useState(initialProgress)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(0)
  const queue = useRef(Promise.resolve())

  function update(command: ProgressCommand) {
    if (!canLearn) {
      return
    }
    setPending((count) => count + 1)
    queue.current = queue.current.then(async () => {
      try {
        const response = await fetch(
          `/api/roadmaps/${encodeURIComponent(roadmap.id)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(command),
          },
        )
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.error ?? 'Unable to save progress.')
        }
        setProgress(result)
        setError(null)
      } catch (error) {
        setError(
          error instanceof Error ? error.message : 'Unable to save progress.',
        )
      } finally {
        setPending((count) => count - 1)
      }
    })
  }

  function setNodeStatus(nodeId: string, status: NodeStatus) {
    if (progress.started) {
      update({ action: 'node', nodeId, status })
    }
  }

  function openNode(nodeId: string) {
    if (
      progress.started &&
      (!progress.nodes[nodeId] || progress.nodes[nodeId] === 'not-started')
    ) {
      update({
        action: 'node',
        nodeId,
        status: 'in-progress',
        onlyIfNotStarted: true,
      })
    }
  }

  return {
    progress,
    summary: summarizeProgress(roadmap, progress),
    error,
    pending: pending > 0,
    start: () => update({ action: 'start' }),
    reset: () => update({ action: 'reset' }),
    openNode,
    setNodeStatus,
  }
}
