import { Pencil } from 'lucide-react'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Roadmap } from '@/components/roadmap'
import { DeleteRoadmap } from '@/components/roadmap/delete-roadmap'
import { ForkAttribution } from '@/components/roadmap/fork-attribution'
import { ForkControls } from '@/components/roadmap/fork-controls'
import { buttonVariants } from '@/components/ui/button'
import { auth } from '@/lib/auth'
import {
  getRoadmap,
  getLearningProgress,
  RoadmapError,
} from '@/lib/roadmap/service'
import { db } from '@/prisma/db'

export default async function RoadmapPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  const record = await getRoadmap(id, session?.user.id).catch(
    (error: unknown) => {
      if (error instanceof RoadmapError && error.status === 404) {
        notFound()
      }
      throw error
    },
  )
  const owned = record.authorId === session?.user.id
  const canLearn = owned
  const progress = canLearn
    ? await getLearningProgress(id, session!.user.id)
    : undefined
  const existingFork =
    session && !owned
      ? await db.orm.public.Roadmap.where({
          sourceId: id,
          authorId: session.user.id,
          deletedAt: null,
        })
          .select('id')
          .first()
      : null

  return (
    <main
      data-roadmap-page
      className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto has-data-[roadmap-maximized=true]:overflow-clip"
    >
      <Roadmap
        key={id}
        roadmap={record.definition}
        initialProgress={progress}
        canLearn={canLearn}
        signedIn={Boolean(session)}
        visibility={owned ? record.visibility : undefined}
        headerActions={
          owned ? (
            <>
              <DeleteRoadmap id={id} title={record.title} />
              <Link
                href={`/roadmaps/${encodeURIComponent(id)}/edit`}
                className={buttonVariants({})}
              >
                <Pencil data-icon="inline-start" />
                Edit roadmap
              </Link>
            </>
          ) : (
            session && (
              <ForkControls id={id} existingForkId={existingFork?.id} />
            )
          )
        }
        descriptionMetadata={
          (!owned || record.sourceId) && (
            <div
              key="description-metadata"
              className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground"
            >
              {!owned && (
                <span className="wrap-break-word">
                  By {record.author?.name ?? 'Unknown author'}
                </span>
              )}
              {record.sourceId && <ForkAttribution source={record.source} />}
            </div>
          )
        }
      />
    </main>
  )
}
