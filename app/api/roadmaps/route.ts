import { NextResponse } from 'next/server'
import { z } from 'zod'

import { auth } from '@/lib/auth'
import {
  createRoadmap,
  readRoadmapBody,
  RoadmapError,
} from '@/lib/roadmap/service'

export async function POST(request: Request) {
  const expectedOrigin = new URL(process.env.BETTER_AUTH_URL ?? request.url)
    .origin
  if (request.headers.get('origin') !== expectedOrigin) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 },
    )
  }
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session) {
      return NextResponse.json(
        { error: 'Sign in to continue.' },
        { status: 401 },
      )
    }
    const id = await createRoadmap(
      session.user.id,
      await readRoadmapBody(request),
    )
    return NextResponse.json({ id }, { status: 201 })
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
    console.error('Roadmap creation failed', error)
    return NextResponse.json(
      { error: 'Unable to create roadmap. Please try again.' },
      { status: 500 },
    )
  }
}
