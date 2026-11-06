import { roadmaps } from '../lib/roadmap/fixtures'
import { authPool, db } from './db'

const authorId = 'dev-roadmap'

async function seed() {
  await db.transaction(async (tx) => {
    await tx.orm.public.User.upsert({
      create: {
        id: authorId,
        name: 'Dev Roadmap',
        email: 'seed@devroadmap.invalid',
        emailVerified: false,
      },
      update: { name: 'Dev Roadmap' },
    })
    for (const roadmap of roadmaps) {
      const data = {
        title: roadmap.title,
        description: roadmap.description,
        definition: JSON.parse(JSON.stringify(roadmap)),
        tags: roadmap.tags,
        visibility: 'public',
      }
      await tx.orm.public.Roadmap.upsert({
        create: {
          ...data,
          id: roadmap.id,
          authorId: roadmap.authorId,
          originalAuthorId: roadmap.authorId,
        },
        update: data,
      })
    }
  })
  console.log(
    'Seeded Dev Roadmap author and public Frontend / Backend roadmaps.',
  )
}

seed()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await db.close()
    await authPool.end()
  })
