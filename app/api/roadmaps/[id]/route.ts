import { NextResponse } from 'next/server'
import { z } from 'zod'

import { auth } from '@/lib/auth'
import {
  changeVisibility,
  deleteRoadmap,
  forkRoadmap,
  getLearningProgress,
  RoadmapError,
  readRoadmapBody,
  saveRoadmap,
  updateLearningProgress,
} from '@/lib/roadmap/service'

type Context = { params: Promise<{ id: string }> }

async function handle(
  request: Request,
  context: Context,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
) {
  try {
    const expectedOrigin = new URL(process.env.BETTER_AUTH_URL ?? request.url)
      .origin
    if (method !== 'GET' && request.headers.get('origin') !== expectedOrigin) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 },
      )
    }
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session) {
      return NextResponse.json(
        { error: 'Sign in to continue.' },
        { status: 401 },
      )
    }
    const { id } = await context.params
    if (method === 'GET') {
      return NextResponse.json(await getLearningProgress(id, session.user.id), {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }
    if (method === 'DELETE') {
      await deleteRoadmap(id, session.user.id)
      return NextResponse.json({ ok: true })
    }
    const body = await readRoadmapBody(request)
    if (method === 'POST') {
      const { visibility } = z
        .object({ visibility: z.enum(['public', 'private']) })
        .parse(body)
      const forkId = await forkRoadmap(id, session.user.id, visibility)
      return NextResponse.json({ id: forkId })
    }
    if (
      body &&
      typeof body === 'object' &&
      'action' in body &&
      body.action === 'visibility'
    ) {
      await changeVisibility(
        id,
        session.user.id,
        'visibility' in body ? body.visibility : undefined,
      )
      return NextResponse.json({ ok: true })
    }
    if (
      body &&
      typeof body === 'object' &&
      'action' in body &&
      body.action === 'edit'
    ) {
      await saveRoadmap(id, session.user.id, body)
      return NextResponse.json({ id })
    }
    return NextResponse.json(
      await updateLearningProgress(id, session.user.id, body),
    )
  } catch (error) {
    if (error instanceof RoadmapError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      )
    }
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return NextResponse.json(
        {
          error:
            error instanceof z.ZodError
              ? error.issues[0]?.message
              : 'Invalid request.',
        },
        { status: 400 },
      )
    }
    console.error('Roadmap request failed', error)
    return NextResponse.json(
      { error: 'Unable to save changes. Please try again.' },
      { status: 500 },
    )
  }
}

export const GET = (request: Request, context: Context) =>
  handle(request, context, 'GET')
export const POST = (request: Request, context: Context) =>
  handle(request, context, 'POST')
export const PATCH = (request: Request, context: Context) =>
  handle(request, context, 'PATCH')
export const DELETE = (request: Request, context: Context) =>
  handle(request, context, 'DELETE')
