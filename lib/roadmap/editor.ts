import type { JSONContent } from '@tiptap/core'
import { z } from 'zod'

import { validateTopicContent } from './content'
import { layoutRoadmap } from './layout'
import { ROADMAP_TAGS } from './tags'
import type {
  ConnectionType,
  Orientation,
  RoadmapDefinition,
  RoadmapNode,
} from './types'

export const ROADMAP_LIMITS = {
  title: 100,
  description: 500,
  topics: 200,
} as const
export const visibilitySchema = z.enum(['public', 'private'])
const titleSchema = z
  .string()
  .max(ROADMAP_LIMITS.title)
  .trim()
  .min(1, 'Enter a title.')
const descriptionSchema = z.string().max(ROADMAP_LIMITS.description).trim()
const connectionSchema = z.strictObject({
  id: z.string().min(1).max(200),
  orientation: z.enum(['up', 'right', 'down', 'left']),
})
export const topicSchema = z.strictObject({
  id: z.string().min(1).max(200),
  title: titleSchema,
  description: descriptionSchema,
  content: z
    .custom<JSONContent>((value) => {
      try {
        validateTopicContent(value as JSONContent)
        return true
      } catch {
        return false
      }
    }, 'Invalid topic content or content limit exceeded.')
    .optional(),
  next: z
    .strictObject({
      required: connectionSchema.optional(),
      optional: z
        .union([connectionSchema, z.array(connectionSchema).max(3)])
        .optional(),
    })
    .optional(),
})
export const roadmapDraftSchema = z
  .strictObject({
    title: titleSchema,
    description: descriptionSchema,
    tags: z
      .array(z.enum(ROADMAP_TAGS))
      .max(ROADMAP_TAGS.length)
      .refine(
        (tags) => new Set(tags).size === tags.length,
        'Tags must be unique.',
      ),
    visibility: visibilitySchema,
    entryNodeId: z.string().min(1).max(200),
    nodes: z.array(topicSchema).min(1).max(ROADMAP_LIMITS.topics),
  })
  .superRefine((draft, context) => {
    try {
      layoutRoadmap({ ...draft, id: 'draft', authorId: 'draft' })
    } catch (error) {
      context.addIssue({
        code: 'custom',
        message:
          error instanceof Error ? error.message : 'Invalid roadmap graph.',
        path: ['nodes'],
      })
    }
  })
export type RoadmapDraft = z.infer<typeof roadmapDraftSchema>

export function connections(node: RoadmapNode) {
  const optional = node.next?.optional
  return [
    ...(node.next?.required
      ? [{ ...node.next.required, type: 'required' as const }]
      : []),
    ...(optional
      ? (Array.isArray(optional) ? optional : [optional]).map((connection) => ({
          ...connection,
          type: 'optional' as const,
        }))
      : []),
  ]
}

export function availableSides(
  roadmap: RoadmapDefinition,
  nodeId: string,
): Orientation[] {
  const node = roadmap.nodes.find((topic) => topic.id === nodeId)!
  const occupied = new Set(
    connections(node).map((connection) => connection.orientation),
  )
  const opposite: Record<Orientation, Orientation> = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  }
  for (const parent of roadmap.nodes) {
    for (const connection of connections(parent)) {
      if (connection.id === nodeId) {
        occupied.add(opposite[connection.orientation])
      }
    }
  }
  return (['up', 'right', 'down', 'left'] as const).filter(
    (side) => !occupied.has(side),
  )
}

export function putTopic(
  roadmap: RoadmapDefinition,
  topic: RoadmapNode,
  parentId?: string,
  orientation?: Orientation,
  type: ConnectionType = 'required',
): RoadmapDefinition {
  const parsed = topicSchema.parse(topic)
  const previous = roadmap.nodes.find((node) => node.id === topic.id)
  const parent = roadmap.nodes.find((node) => node.id === parentId)
  const connection =
    parent &&
    connections(parent).find((connection) => connection.id === topic.id)
  const unchangedConnection =
    !parentId ||
    (connection?.type === type && connection.orientation === orientation)
  if (
    previous &&
    unchangedConnection &&
    JSON.stringify(topicSchema.parse(previous)) === JSON.stringify(parsed)
  ) {
    return roadmap
  }
  const exists = Boolean(previous)
  const nodes = roadmap.nodes.map((node) =>
    node.id === topic.id ? parsed : { ...node },
  )
  if (!exists) {
    nodes.push(parsed)
  }
  if (parentId && orientation && !unchangedConnection) {
    const parent = nodes.find((node) => node.id === parentId)!
    if (
      type === 'required' &&
      parent.next?.required &&
      parent.next.required.id !== topic.id
    ) {
      throw new Error('This topic already has a required next topic.')
    }
    const optional = connections(parent)
      .filter(
        (connection) =>
          connection.type === 'optional' && connection.id !== topic.id,
      )
      .map(({ id, orientation }) => ({ id, orientation }))
    const required =
      parent.next?.required?.id === topic.id ? undefined : parent.next?.required
    parent.next = {
      required: type === 'required' ? { id: topic.id, orientation } : required,
      optional:
        type === 'optional'
          ? [...optional, { id: topic.id, orientation }]
          : optional,
    }
  }
  const result = {
    ...roadmap,
    entryNodeId: roadmap.entryNodeId || topic.id,
    nodes,
  }
  roadmapDraftSchema.parse({
    title: result.title,
    description: result.description,
    tags: result.tags,
    visibility: 'private',
    entryNodeId: result.entryNodeId,
    nodes: result.nodes,
  })
  return result
}

export function removeBranch(
  roadmap: RoadmapDefinition,
  nodeId: string,
): RoadmapDefinition {
  if (nodeId === roadmap.entryNodeId) {
    throw new Error('The starting topic cannot be deleted.')
  }
  const removed = new Set([nodeId])
  const byId = new Map(roadmap.nodes.map((node) => [node.id, node]))
  for (const id of removed) {
    for (const connection of connections(byId.get(id)!)) {
      removed.add(connection.id)
    }
  }
  return {
    ...roadmap,
    nodes: roadmap.nodes
      .filter((node) => !removed.has(node.id))
      .map((node) => ({
        ...node,
        next: {
          required:
            node.next?.required && !removed.has(node.next.required.id)
              ? node.next.required
              : undefined,
          optional: connections(node)
            .filter(
              (connection) =>
                connection.type === 'optional' && !removed.has(connection.id),
            )
            .map(({ id, orientation }) => ({ id, orientation })),
        },
      })),
  }
}
