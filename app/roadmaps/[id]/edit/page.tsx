import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { ForkAttribution } from '@/components/roadmap/fork-attribution'
import { RoadmapEditor } from '@/components/roadmap/roadmap-editor'
import { auth } from '@/lib/auth'
import {
  getLearningProgress,
  getRoadmap,
  RoadmapError,
} from '@/lib/roadmap/service'

export default async function EditRoadmapPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    redirect(
      `/sign-in?next=${encodeURIComponent(`/roadmaps/${encodeURIComponent(id)}/edit`)}`,
    )
  }
  const record = await getRoadmap(id, session.user.id).catch(
    (error: unknown) => {
      if (error instanceof RoadmapError && error.status === 404) {
        notFound()
      }
      throw error
    },
  )
  if (record.authorId !== session.user.id) {
    notFound()
  }
  const progress = await getLearningProgress(id, session.user.id)
  return (
    <RoadmapEditor
      initial={record.definition}
      userId={session.user.id}
      initialVisibility={record.visibility}
      attribution={
        record.sourceId && <ForkAttribution source={record.source} />
      }
      version={record.updatedAt.toISOString()}
      started={progress?.started}
    />
  )
}
