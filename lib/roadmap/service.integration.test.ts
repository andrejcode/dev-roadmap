import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  changeVisibility,
  createRoadmap,
  deleteRoadmap,
  forkRoadmap,
  getLearningProgress,
  getRoadmap,
  searchRoadmaps,
  saveRoadmap,
  readRoadmapBody,
  updateLearningProgress,
} from './service'
import { auth } from '@/lib/auth'
import { authPool, db } from '@/prisma/db'

let learnerId: string
let otherId: string
let forkId: string

beforeAll(async () => {
  if (process.env.ROADMAP_INTEGRATION_TEST !== 'true') {
    throw new Error(
      'Run with pnpm test:integration against an isolated database.',
    )
  }
  for (const name of ['learner', 'other']) {
    const result = await auth.api.signUpEmail({
      body: {
        email: `${name}@example.com`,
        name,
        password: 'A-test-password-12345!',
      },
    })
    if (name === 'learner') {
      learnerId = result.user.id
    } else {
      otherId = result.user.id
    }
  }
})

afterAll(async () => {
  await db.close()
  await authPool.end()
})

describe('database roadmap workflow', () => {
  it('seeds only two public originals and supports case-insensitive title, description and controlled-tag search', async () => {
    expect(await searchRoadmaps()).toHaveLength(2)
    expect((await searchRoadmaps({ query: 'FRONTEND' }))[0].id).toBe('frontend')
    expect((await searchRoadmaps({ query: 'html' }))[0].id).toBe('frontend')
    expect((await searchRoadmaps({ query: 'html' }))[0]).toMatchObject({
      authorId: 'dev-roadmap',
      tags: ['frontend', 'html', 'css', 'javascript', 'typescript'],
    })
    expect((await getRoadmap('frontend')).definition).toMatchObject({
      authorId: 'dev-roadmap',
      tags: ['frontend', 'html', 'css', 'javascript', 'typescript'],
    })
    expect((await searchRoadmaps({ tag: 'backend' }))[0].id).toBe('backend')
    expect(await searchRoadmaps({ tag: 'invented-tag' })).toEqual([])
    expect(await searchRoadmaps({ query: "%' OR TRUE --" })).toEqual([])
    expect(await searchRoadmaps({ query: '%' })).toEqual([])
  })

  it('makes one independent private snapshot even for simultaneous fork requests', async () => {
    const ids = await Promise.all([
      forkRoadmap('frontend', learnerId, 'private'),
      forkRoadmap('frontend', learnerId, 'public'),
    ])
    expect(ids[0]).toBe(ids[1])
    forkId = ids[0]
    const fork = await getRoadmap(forkId, learnerId)
    expect(fork).toMatchObject({
      authorId: learnerId,
      originalAuthorId: 'dev-roadmap',
      sourceId: 'frontend',
      visibility: 'private',
    })
    expect(fork.definition).toMatchObject({
      id: forkId,
      authorId: learnerId,
      tags: ['frontend', 'html', 'css', 'javascript', 'typescript'],
    })
    const storedFork = await db.orm.public.Roadmap.where({ id: forkId }).first()
    expect(storedFork?.definition).toMatchObject({
      id: forkId,
      authorId: learnerId,
      tags: fork.tags,
    })
    const source = await getRoadmap('frontend')
    await db.orm.public.Roadmap.where({ id: 'frontend' }).update({
      title: 'Updated source',
    })
    expect((await getRoadmap(forkId, learnerId)).title).toBe(source.title)
    await db.orm.public.Roadmap.where({ id: 'frontend' }).update({
      title: source.title,
    })
    expect(await getLearningProgress(forkId, learnerId)).toEqual({
      started: false,
      nodes: {},
    })
  })

  it('hides private forks from strangers and search, and authorizes visibility changes', async () => {
    await expect(getRoadmap(forkId)).rejects.toMatchObject({ status: 404 })
    await expect(getRoadmap(forkId, otherId)).rejects.toMatchObject({
      status: 404,
    })
    await expect(forkRoadmap(forkId, otherId, 'public')).rejects.toMatchObject({
      status: 404,
    })
    await expect(
      changeVisibility(forkId, otherId, 'public'),
    ).rejects.toMatchObject({ status: 404 })
    expect(await searchRoadmaps()).toHaveLength(2)
    await changeVisibility(forkId, learnerId, 'public')
    expect(await searchRoadmaps()).toHaveLength(3)
    expect((await getRoadmap(forkId)).originalAuthor?.name).toBe('Dev Roadmap')
    expect(await searchRoadmaps({ authorId: learnerId })).toHaveLength(1)
  })

  it('persists learning per fork and never exposes it to other users', async () => {
    await expect(
      updateLearningProgress(forkId, learnerId, {
        action: 'node',
        nodeId: 'html',
        status: 'completed',
      }),
    ).rejects.toMatchObject({ status: 409 })
    await updateLearningProgress(forkId, learnerId, { action: 'start' })
    await updateLearningProgress(forkId, learnerId, {
      action: 'node',
      nodeId: 'html',
      status: 'completed',
    })
    await updateLearningProgress(forkId, learnerId, {
      action: 'node',
      nodeId: 'html',
      status: 'in-progress',
      onlyIfNotStarted: true,
    })
    expect(await getLearningProgress(forkId, learnerId)).toEqual({
      started: true,
      nodes: { html: 'completed' },
    })
    const mine = { authorId: learnerId, viewerId: learnerId }
    expect((await searchRoadmaps(mine))[0].progress).toMatchObject({
      status: 'in-progress',
      completed: 1,
      percentage: 6,
    })
    const explore = await searchRoadmaps({ viewerId: otherId })
    const publicFork = explore.find(({ id }) => id === forkId)
    expect(publicFork).toBeDefined()
    expect(publicFork).not.toHaveProperty('progress')
    await expect(getLearningProgress(forkId, otherId)).rejects.toMatchObject({
      status: 404,
    })
    await expect(
      updateLearningProgress(forkId, otherId, { action: 'reset' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      updateLearningProgress('frontend', learnerId, { action: 'start' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      updateLearningProgress(forkId, learnerId, {
        action: 'node',
        nodeId: 'invented',
        status: 'completed',
      }),
    ).rejects.toMatchObject({ status: 400 })
    const otherFork = await forkRoadmap('frontend', otherId, 'private')
    expect(await getLearningProgress(otherFork, otherId)).toEqual({
      started: false,
      nodes: {},
    })
    await updateLearningProgress(forkId, learnerId, { action: 'reset' })
    expect((await searchRoadmaps(mine))[0].progress).toMatchObject({
      status: 'not-started',
      completed: 0,
      percentage: 0,
    })
    expect(await getLearningProgress(forkId, learnerId)).toEqual({
      started: false,
      nodes: {},
    })
  })

  it('rejects invalid visibility and node statuses', async () => {
    await expect(
      forkRoadmap('backend', learnerId, 'unlisted'),
    ).rejects.toThrow()
    await expect(
      updateLearningProgress(forkId, learnerId, {
        action: 'node',
        nodeId: 'html',
        status: 'invalid',
      }),
    ).rejects.toThrow()
  })
})

describe('roadmap editing', () => {
  it('bounds request bodies even with a misleading content length', async () => {
    const request = (body: string, length: string) =>
      new Request('https://example.com/api/roadmaps', {
        method: 'POST',
        headers: { 'content-length': length },
        body,
      })
    expect(await readRoadmapBody(request('{"title":"Roadmap"}', '19'))).toEqual(
      { title: 'Roadmap' },
    )
    await expect(
      readRoadmapBody(request('{}', '8000001')),
    ).rejects.toMatchObject({ status: 413 })
    await expect(
      readRoadmapBody(request('a'.repeat(8000001), '1')),
    ).rejects.toMatchObject({ status: 413 })
    await expect(readRoadmapBody(request('{', '1'))).rejects.toBeInstanceOf(
      SyntaxError,
    )
  })
  it('creates private originals, validates saves, authorizes owners, and resets only the changed copy', async () => {
    const draft = {
      title: 'My original',
      description: '',
      tags: ['frontend'],
      visibility: 'private',
      entryNodeId: 'entry',
      nodes: [{ id: 'entry', title: 'Start', description: '' }],
    }
    const id = await createRoadmap(learnerId, draft)
    const original = await getRoadmap(id, learnerId)
    expect(original).toMatchObject({
      sourceId: null,
      authorId: learnerId,
      originalAuthorId: learnerId,
    })
    await expect(getRoadmap(id, otherId)).rejects.toMatchObject({ status: 404 })
    const command = {
      draft: { ...draft, title: 'Edited original' },
      version: original.updatedAt.toISOString(),
      resetProgress: true,
    }
    await expect(saveRoadmap(id, otherId, command)).rejects.toMatchObject({
      status: 404,
    })
    await expect(
      saveRoadmap(id, learnerId, {
        ...command,
        draft: { ...draft, title: 'a'.repeat(101) },
      }),
    ).rejects.toThrow()
    expect((await getRoadmap(id, learnerId)).title).toBe('My original')
    await saveRoadmap(id, learnerId, command)
    await expect(saveRoadmap(id, learnerId, command)).rejects.toMatchObject({
      status: 409,
    })
    await changeVisibility(id, learnerId, 'public')
    await updateLearningProgress(id, learnerId, { action: 'start' })
    await updateLearningProgress(id, learnerId, {
      action: 'node',
      nodeId: 'entry',
      status: 'completed',
    })
    const copyId = await forkRoadmap(id, otherId, 'private')
    await updateLearningProgress(copyId, otherId, { action: 'start' })
    await updateLearningProgress(copyId, otherId, {
      action: 'node',
      nodeId: 'entry',
      status: 'completed',
    })
    const copy = await getRoadmap(copyId, otherId)
    const edit = {
      draft: { ...draft, title: 'Edited original' },
      version: copy.updatedAt.toISOString(),
      resetProgress: false,
    }
    await saveRoadmap(copyId, otherId, edit)
    expect((await getLearningProgress(copyId, otherId)).nodes).toEqual({
      entry: 'completed',
    })
    edit.draft.nodes[0].title = 'Changed topic'
    await expect(saveRoadmap(copyId, otherId, edit)).rejects.toMatchObject({
      status: 409,
    })
    await expect(
      saveRoadmap(copyId, otherId, {
        ...edit,
        resetProgress: true,
        draft: { ...edit.draft, nodes: [] },
      }),
    ).rejects.toThrow()
    expect((await getLearningProgress(copyId, otherId)).started).toBe(true)
    await saveRoadmap(copyId, otherId, { ...edit, resetProgress: true })
    expect(await getLearningProgress(copyId, otherId)).toEqual({
      started: false,
      nodes: {},
    })
    expect((await getRoadmap(id)).definition.nodes[0].title).toBe('Start')
    expect(await getLearningProgress(id, learnerId)).toEqual({
      started: true,
      nodes: { entry: 'completed' },
    })
  })

  it('protects creation from anonymous and cross-origin requests', async () => {
    const { POST } = await import('@/app/api/roadmaps/route')
    const origin = process.env.BETTER_AUTH_URL!
    expect(
      (
        await POST(
          new Request(`${origin}/api/roadmaps`, {
            method: 'POST',
            headers: { origin },
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await POST(
          new Request(`${origin}/api/roadmaps`, {
            method: 'POST',
            headers: { origin: 'https://other.example' },
          }),
        )
      ).status,
    ).toBe(403)
  })
})

describe('fork attribution', () => {
  it('credits the immediate source and keeps edited forks independent across three authors', async () => {
    const intermediateId = await forkRoadmap('backend', learnerId, 'public')
    const intermediate = await getRoadmap(intermediateId, learnerId)
    expect(intermediate.source).toEqual({
      author: { name: 'Dev Roadmap' },
      href: '/roadmaps/backend',
    })
    await db.orm.public.Roadmap.where({ id: intermediateId }).update({
      title: 'Edited intermediate',
      description: 'Changes by learner',
      definition: {
        ...intermediate.definition,
        title: 'Edited intermediate',
        description: 'Changes by learner',
      },
    })
    const descendantId = await forkRoadmap(intermediateId, otherId, 'public')
    const descendant = await getRoadmap(descendantId)
    expect(descendant).toMatchObject({
      sourceId: intermediateId,
      originalAuthorId: 'dev-roadmap',
      source: {
        author: { name: 'learner' },
        href: `/roadmaps/${intermediateId}`,
      },
      definition: {
        authorId: otherId,
        title: 'Edited intermediate',
        description: 'Changes by learner',
      },
    })
    const listed = await searchRoadmaps({
      authorId: otherId,
      viewerId: otherId,
    })
    expect(
      listed.find((roadmap) => roadmap.id === descendantId)?.source,
    ).toEqual(descendant.source)
    await db.orm.public.Roadmap.where({ id: intermediateId }).update({
      title: 'Later edits',
      definition: { ...intermediate.definition, title: 'Later edits' },
    })
    expect((await getRoadmap(descendantId)).definition).toEqual(
      descendant.definition,
    )
    expect((await getRoadmap(descendantId)).title).toBe('Edited intermediate')

    await changeVisibility(intermediateId, learnerId, 'private')
    await expect(getRoadmap(intermediateId, otherId)).rejects.toMatchObject({
      status: 404,
    })
    expect((await getRoadmap(descendantId)).source).toEqual({
      author: { name: 'learner' },
      href: null,
    })
    expect((await getRoadmap(descendantId, otherId)).source?.href).toBeNull()
    expect((await getRoadmap(descendantId, learnerId)).source?.href).toBe(
      `/roadmaps/${intermediateId}`,
    )
    const publicResults = await searchRoadmaps()
    expect(publicResults.some((roadmap) => roadmap.id === intermediateId)).toBe(
      false,
    )
    expect(
      publicResults.find((roadmap) => roadmap.id === descendantId)?.source,
    ).toEqual({
      author: { name: 'learner' },
      href: null,
    })
    const ownerResults = await searchRoadmaps({ viewerId: learnerId })
    expect(
      ownerResults.find((roadmap) => roadmap.id === descendantId)?.source?.href,
    ).toBe(`/roadmaps/${intermediateId}`)
    expect((await getRoadmap('backend')).source).toBeNull()
  })
})

describe('roadmap deletion', () => {
  it('only lets owners delete originals, removes progress, and preserves forks and attribution', async () => {
    const draft = {
      title: 'Deletion test original',
      description: '',
      tags: [],
      visibility: 'public',
      entryNodeId: 'entry',
      nodes: [{ id: 'entry', title: 'Start', description: '' }],
    }
    const id = await createRoadmap(learnerId, draft)
    const original = await getRoadmap(id, learnerId)
    await expect(deleteRoadmap(id, otherId)).rejects.toMatchObject({
      status: 404,
    })
    const descendantId = await forkRoadmap(id, otherId, 'public')
    await updateLearningProgress(descendantId, otherId, { action: 'start' })
    await updateLearningProgress(descendantId, otherId, {
      action: 'node',
      nodeId: 'entry',
      status: 'completed',
    })
    const descendant = await getRoadmap(descendantId)
    const descendantProgress = await getLearningProgress(descendantId, otherId)
    await updateLearningProgress(id, learnerId, { action: 'start' })
    await updateLearningProgress(id, learnerId, {
      action: 'node',
      nodeId: 'entry',
      status: 'completed',
    })
    const learning = await db.orm.public.Learning.where({
      roadmapId: id,
    }).first()
    await deleteRoadmap(id, learnerId)
    for (const viewer of [undefined, learnerId, otherId]) {
      await expect(getRoadmap(id, viewer)).rejects.toMatchObject({
        status: 404,
      })
      expect((await getRoadmap(descendantId, viewer)).source).toEqual({
        author: { name: 'learner' },
        href: null,
      })
    }
    for (const options of [{}, { authorId: learnerId, viewerId: learnerId }]) {
      expect((await searchRoadmaps(options)).some((row) => row.id === id)).toBe(
        false,
      )
    }
    const listed = await searchRoadmaps({
      authorId: otherId,
      viewerId: learnerId,
    })
    expect(
      listed.find((row) => row.id === descendantId)?.source?.href,
    ).toBeNull()
    expect((await getRoadmap(descendantId)).definition).toEqual(
      descendant.definition,
    )
    expect(await getLearningProgress(descendantId, otherId)).toEqual(
      descendantProgress,
    )
    expect(
      await db.orm.public.Learning.where({ roadmapId: id }).first(),
    ).toBeNull()
    expect(
      await db.orm.public.NodeProgress.where({
        learningId: learning!.id,
      }).all(),
    ).toEqual([])
    await expect(getLearningProgress(id, learnerId)).rejects.toMatchObject({
      status: 404,
    })
    await expect(
      updateLearningProgress(id, learnerId, { action: 'start' }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(
      changeVisibility(id, learnerId, 'public'),
    ).rejects.toMatchObject({
      status: 404,
    })
    await expect(
      saveRoadmap(id, learnerId, {
        draft,
        version: original.updatedAt.toISOString(),
        resetProgress: true,
      }),
    ).rejects.toMatchObject({ status: 404 })
    await expect(forkRoadmap(id, otherId, 'private')).rejects.toMatchObject({
      status: 404,
    })
    await expect(deleteRoadmap(id, learnerId)).rejects.toMatchObject({
      status: 404,
    })
  })

  it('allows replacing a deleted fork without breaking its descendants', async () => {
    const id = await forkRoadmap('backend', otherId, 'public')
    const descendantId = await forkRoadmap(id, learnerId, 'private')
    await deleteRoadmap(id, otherId)
    const replacementId = await forkRoadmap('backend', otherId, 'private')
    expect(replacementId).not.toBe(id)
    expect((await getRoadmap(replacementId, otherId)).sourceId).toBe('backend')
    expect((await getRoadmap(descendantId, learnerId)).source).toEqual({
      author: { name: 'other' },
      href: null,
    })
  })
})

describe('authentication', () => {
  it('rejects anonymous progress access and cross-origin mutations', async () => {
    const { GET, POST, DELETE } = await import('@/app/api/roadmaps/[id]/route')
    const context = { params: Promise.resolve({ id: forkId }) }
    const origin = process.env.BETTER_AUTH_URL!
    expect(
      (await GET(new Request(`${origin}/api/roadmaps/${forkId}`), context))
        .status,
    ).toBe(401)
    const crossOrigin = new Request(`${origin}/api/roadmaps/${forkId}`, {
      method: 'POST',
      headers: {
        origin: 'https://other.example',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ visibility: 'public' }),
    })
    expect((await POST(crossOrigin, context)).status).toBe(403)
    const missingOrigin = new Request(`${origin}/api/roadmaps/${forkId}`, {
      method: 'POST',
    })
    expect((await POST(missingOrigin, context)).status).toBe(403)
    for (const requestOrigin of ['https://other.example', undefined, origin]) {
      const request = new Request(`${origin}/api/roadmaps/${forkId}`, {
        method: 'DELETE',
        headers: requestOrigin ? { origin: requestOrigin } : {},
      })
      expect((await DELETE(request, context)).status).toBe(
        requestOrigin === origin ? 401 : 403,
      )
    }
  })

  it('creates an immediate session without email verification and supports password sign-in', async () => {
    const registered = await auth.api.signUpEmail({
      body: {
        name: 'Unverified',
        email: 'unverified@example.com',
        password: 'A-test-password-12345!',
      },
    })
    expect(registered.token).toEqual(expect.any(String))
    expect(registered.user.emailVerified).toBe(false)
    const response = await auth.api.signInEmail({
      body: {
        email: 'unverified@example.com',
        password: 'A-test-password-12345!',
      },
      asResponse: true,
    })
    expect(response.status).toBe(200)
    const cookies = response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(';')[0])
      .join('; ')
    const session = await auth.api.getSession({
      headers: new Headers({ cookie: cookies }),
    })
    expect(session?.user.id).toBe(registered.user.id)
  })

  it('rejects incorrect passwords', async () => {
    await expect(
      auth.api.signInEmail({
        body: {
          email: 'learner@example.com',
          password: 'an-incorrect-password-12345',
        },
      }),
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it.each([
    ['too-short', 'Use at least 12 characters.'],
    ['a'.repeat(129), 'Use no more than 128 characters.'],
    ['lowercase-password-123!', 'Add at least one uppercase letter.'],
    ['UPPERCASE-PASSWORD-123!', 'Add at least one lowercase letter.'],
    ['Password-without-digits!', 'Add at least one number.'],
    ['PasswordWithoutSymbols123', 'Add at least one symbol.'],
  ])(
    'rejects weak passwords in direct signup requests',
    async (password, message) => {
      await expect(
        auth.api.signUpEmail({
          body: {
            name: 'Invalid password',
            email: 'invalid-password@example.com',
            password,
          },
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        body: { code: 'VALIDATION_ERROR', message },
      })
      expect(
        await db.orm.public.User.where({
          email: 'invalid-password@example.com',
        }).first(),
      ).toBeNull()
    },
  )
})
