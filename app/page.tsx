import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { buttonVariants } from '@/components/ui/button'

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <h1 className="font-heading text-3xl font-semibold sm:text-4xl">
        Welcome to DevRoadmap
      </h1>
      <Link href="/roadmaps" className={buttonVariants({ size: 'lg' })}>
        Browse roadmaps
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </Link>
    </main>
  )
}
