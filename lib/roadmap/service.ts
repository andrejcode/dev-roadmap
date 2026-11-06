import { randomUUID } from 'node:crypto'
import { or } from '@prisma/orm-postgres/orm-client'
import { z } from 'zod'

import { db } from '@/prisma/db'
import { EMPTY_PROGRESS, type LearningProgress } from './progress'
import { ROADMAP_TAGS, type RoadmapTag } from './tags'
import type { RoadmapDefinition } from './types'

export class RoadmapError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
  }
}

export const visibilitySchema = z.enum(['public', 'private'])
export const progressCommandSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }),
  z.object({ action: z.literal('reset') }),
  z.object({
    action: z.literal('node'),
    nodeId: z.string().min(1).max(200),
    status: z.enum(['not-started', 'in-progress', 'completed', 'skipped']),
    onlyIfNotStarted: z.boolean().optional(),
  }),
])
export type ProgressCommand = z.infer<typeof progressCommandSchema>

function getSourceAttribution(
  source: {
    id: string
    authorId: string
    visibility: string
    author: { name: string } | null
  } | null,
  viewerId?: string,
) {
  if (!source) {
    return null
  }
  return {
    author: source.author,
    href:
      source.visibility === 'public' || source.authorId === viewerId
        ? `/roadmaps/${source.id}`
        : null,
  }
}

export async function searchRoadmaps({
  query = '',
  tag = '',
  page = 1,
  authorId,
  viewerId,
}: {
  query?: string
  tag?: string
  page?: number
  authorId?: string
  viewerId?: string
} = {}) {
  if (tag && !ROADMAP_TAGS.some((value) => value === tag)) {
    return []
  }
  const pattern = `%${query
    .trim()
    .slice(0, 200)
    .replace(/[\\%_]/g, '\\$&')}%`
  const offset = (Math.max(1, Math.min(10000, Math.floor(page) || 1)) - 1) * 24
  const ids = await db.query(
    db.raw.sql`
    SELECT "id" FROM "public"."roadmap"
    WHERE (${authorId ?? ''} <> '' AND "authorId" = ${authorId ?? ''}
      OR ${authorId ?? ''} = '' AND "visibility" = 'public')
    AND ("title" ILIKE ${pattern} OR "description" ILIKE ${pattern}
      OR array_to_string("tags", ' ') ILIKE ${pattern})
    AND (${tag} = '' OR ${tag} = ANY("tags"))
    ORDER BY "title", "id" LIMIT 25 OFFSET ${offset}
  `
      .returnsRow({ id: 'pg/text@1' })
      .build(),
  )
  if (!ids.length) {
    return []
  }
  const records = await db.orm.public.Roadmap.where((roadmap) =>
    roadmap.id.in(ids.map(({ id }) => id)),
  )
    .select(
      'id',
      'authorId',
      'title',
      'description',
      'tags',
      'visibility',
      'sourceId',
      'definition',
    )
    .include('author', (author) => author.select('id', 'name'))
    .include('originalAuthor', (author) => author.select('id', 'name'))
    .include('source', (source) =>
      source
        .select('id', 'authorId', 'visibility')
        .include('author', (author) => author.select('name')),
    )
    .orderBy([(roadmap) => roadmap.title.asc(), (roadmap) => roadmap.id.asc()])
    .all()
  return records.map(({ definition, source, ...record }) => ({
    ...record,
    source: getSourceAttribution(source, viewerId),
    topics: (definition as RoadmapDefinition).nodes.length,
  }))
}

export async function getRoadmap(id: string, userId?: string) {
  const record = await db.orm.public.Roadmap.where({ id })
    .where((roadmap) =>
      or(roadmap.visibility.eq('public'), roadmap.authorId.eq(userId ?? '')),
    )
    .include('author', (author) => author.select('id', 'name'))
    .include('originalAuthor', (author) => author.select('id', 'name'))
    .include('source', (source) =>
      source
        .select('id', 'authorId', 'visibility')
        .include('author', (author) => author.select('name')),
    )
    .first()
  if (!record) {
    throw new RoadmapError('Roadmap not found.', 404)
  }
  return {
    ...record,
    source: getSourceAttribution(record.source, userId),
    definition: {
      ...(record.definition as RoadmapDefinition),
      id: record.id,
      authorId: record.authorId,
      tags: record.tags as RoadmapTag[],
    },
  }
}

export async function forkRoadmap(
  sourceId: string,
  userId: string,
  visibility: unknown,
) {
  const selectedVisibility = visibilitySchema.parse(visibility)
  return db.transaction(async (tx) => {
    const source = await tx.orm.public.Roadmap.where({ id: sourceId })
      .forNoKeyUpdate()
      .first()
    if (
      !source ||
      (source.visibility !== 'public' && source.authorId !== userId)
    ) {
      throw new RoadmapError('Roadmap not found.', 404)
    }
    if (source.authorId === userId) {
      return source.id
    }
    const existing = await tx.orm.public.Roadmap.where({
      sourceId,
      authorId: userId,
    }).first()
    if (existing) {
      return existing.id
    }
    const id = randomUUID()
    await tx.orm.public.Roadmap.create({
      id,
      title: source.title,
      description: source.description,
      definition: {
        ...(source.definition as RoadmapDefinition),
        id,
        authorId: userId,
        tags: source.tags,
      },
      tags: source.tags,
      visibility: selectedVisibility,
      sourceId,
      authorId: userId,
      originalAuthorId: source.originalAuthorId,
    })
    await tx.orm.public.Learning.create({ id: randomUUID(), roadmapId: id })
    return id
  })
}

export async function changeVisibility(
  id: string,
  userId: string,
  visibility: unknown,
) {
  const selectedVisibility = visibilitySchema.parse(visibility)
  const updated = await db.orm.public.Roadmap.where({
    id,
    authorId: userId,
  }).update({ visibility: selectedVisibility })
  if (!updated) {
    throw new RoadmapError('Roadmap not found.', 404)
  }
}

export async function getLearningProgress(
  id: string,
  userId: string,
): Promise<LearningProgress> {
  const owned = await db.orm.public.Roadmap.where({
    id,
    authorId: userId,
  }).first()
  if (!owned?.sourceId) {
    throw new RoadmapError('Learning requires your own fork.', 404)
  }
  const learning = await db.orm.public.Learning.where({ roadmapId: id }).first()
  if (!learning?.started) {
    return EMPTY_PROGRESS
  }
  const nodes = await db.orm.public.NodeProgress.where({
    learningId: learning.id,
  }).all()
  return {
    started: true,
    nodes: Object.fromEntries(
      nodes.map((node) => [node.nodeId, node.status]),
    ) as LearningProgress['nodes'],
  }
}

export async function updateLearningProgress(
  id: string,
  userId: string,
  input: unknown,
) {
  const command = progressCommandSchema.parse(input)
  await db.transaction(async (tx) => {
    const roadmap = await tx.orm.public.Roadmap.where({ id, authorId: userId })
      .forNoKeyUpdate()
      .first()
    if (!roadmap?.sourceId) {
      throw new RoadmapError('Learning requires your own fork.', 404)
    }
    const learning = await tx.orm.public.Learning.where({
      roadmapId: id,
    }).first()
    if (!learning) {
      throw new RoadmapError('Learning record not found.', 404)
    }
    if (command.action === 'reset') {
      await tx.orm.public.NodeProgress.where({
        learningId: learning.id,
      }).deleteAll()
      await tx.orm.public.Learning.where({ id: learning.id }).update({
        started: false,
      })
    } else if (command.action === 'start') {
      await tx.orm.public.Learning.where({ id: learning.id }).update({
        started: true,
      })
    } else {
      const definition = roadmap.definition as RoadmapDefinition
      if (!definition.nodes.some((node) => node.id === command.nodeId)) {
        throw new RoadmapError('Unknown roadmap topic.', 400)
      }
      if (!learning.started) {
        throw new RoadmapError('Start learning first.', 409)
      }
      const current = await tx.orm.public.NodeProgress.where({
        learningId: learning.id,
        nodeId: command.nodeId,
      }).first()
      if (
        command.onlyIfNotStarted &&
        current &&
        current.status !== 'not-started'
      ) {
        return
      }
      if (current) {
        await tx.orm.public.NodeProgress.where({ id: current.id }).update({
          status: command.status,
        })
      } else {
        await tx.orm.public.NodeProgress.create({
          id: randomUUID(),
          learningId: learning.id,
          nodeId: command.nodeId,
          status: command.status,
        })
      }
    }
  })
  return getLearningProgress(id, userId)
}
