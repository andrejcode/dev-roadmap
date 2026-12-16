import { ArrowLeft, Pencil } from 'lucide-react'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Roadmap } from '@/components/roadmap'
import { DeleteRoadmap } from '@/components/roadmap/delete-roadmap'
import { ForkAttribution } from '@/components/roadmap/fork-attribution'
import { ForkControls } from '@/components/roadmap/fork-controls'
import { Badge } from '@/components/ui/badge'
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
      <div
        data-roadmap-chrome
        className="flex shrink-0 flex-wrap items-end justify-between gap-3 px-4 pt-4 sm:px-6"
      >
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Roadmaps
        </Link>
        {owned && (
          <Link
            href={`/roadmaps/${encodeURIComponent(id)}/edit`}
            className="inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit roadmap
          </Link>
        )}
      </div>
      <Roadmap
        key={id}
        roadmap={record.definition}
        initialProgress={progress}
        canLearn={canLearn}
        signedIn={Boolean(session)}
        headerActions={
          <div className="flex flex-wrap items-end gap-3">
            <ForkControls
              id={id}
              signedIn={Boolean(session)}
              owned={owned}
              visibility={record.visibility}
              existingForkId={existingFork?.id}
            />
            {owned && <DeleteRoadmap id={id} title={record.title} />}
          </div>
        }
        titleMetadata={
          <div
            key="title-metadata"
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            {owned && <Badge variant="outline">{record.visibility}</Badge>}
            {record.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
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
