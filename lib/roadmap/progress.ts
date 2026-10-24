import type { RoadmapDefinition } from './types'

export type NodeStatus = 'not-started' | 'in-progress' | 'completed' | 'skipped'

export type LearningProgress = {
  started: boolean
  nodes: Record<string, NodeStatus>
}

export const EMPTY_PROGRESS: LearningProgress = { started: false, nodes: {} }

export const STATUS_LABELS = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
  skipped: 'Skipped',
} satisfies Record<NodeStatus, string>

export function summarizeProgress(
  roadmap: RoadmapDefinition,
  progress: LearningProgress,
) {
  const nodes = new Map(roadmap.nodes.map((node) => [node.id, node]))
  const required = new Set<string>()
  let nextId: string | undefined = roadmap.entryNodeId

  while (nextId && nodes.has(nextId) && !required.has(nextId)) {
    required.add(nextId)
    nextId = nodes.get(nextId)?.next?.required?.id
  }

  const completed = roadmap.nodes.filter(
    (node) => progress.nodes[node.id] === 'completed',
  ).length
  const requiredCompleted = [...required].filter(
    (id) => progress.nodes[id] === 'completed',
  ).length
  const status: Exclude<NodeStatus, 'skipped'> = !progress.started
    ? 'not-started'
    : required.size > 0 && requiredCompleted === required.size
      ? 'completed'
      : 'in-progress'

  return {
    status,
    completed,
    percentage: roadmap.nodes.length
      ? Math.round((completed / roadmap.nodes.length) * 100)
      : 0,
    requiredCompleted,
    requiredTotal: required.size,
  }
}

export function parseProgress(
  value: string | null,
  roadmap: RoadmapDefinition,
): LearningProgress {
  try {
    const parsed: unknown = JSON.parse(value ?? 'null')
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('started' in parsed) ||
      parsed.started !== true ||
      !('nodes' in parsed) ||
      !parsed.nodes ||
      typeof parsed.nodes !== 'object'
    ) {
      return EMPTY_PROGRESS
    }

    const saved = parsed.nodes
    const nodes: Record<string, NodeStatus> = {}
    for (const node of roadmap.nodes) {
      const status = Object.hasOwn(saved, node.id)
        ? (saved as Record<string, unknown>)[node.id]
        : undefined
      if (
        status === 'not-started' ||
        status === 'in-progress' ||
        status === 'completed' ||
        status === 'skipped'
      ) {
        nodes[node.id] = status
      }
    }
    return { started: true, nodes }
  } catch {
    return EMPTY_PROGRESS
  }
}
