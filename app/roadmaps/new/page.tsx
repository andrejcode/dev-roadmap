import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { RoadmapEditor } from '@/components/roadmap/roadmap-editor'
import { auth } from '@/lib/auth'

export default async function NewRoadmapPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    redirect('/sign-in?next=%2Froadmaps%2Fnew')
  }
  return <RoadmapEditor userId={session.user.id} />
}
