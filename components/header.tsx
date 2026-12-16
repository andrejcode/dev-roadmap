import { headers } from 'next/headers'
import Link from 'next/link'

import { AccountMenu } from './account-menu'
import { ModeToggle } from './mode-toggle'
import { auth } from '@/lib/auth'

export async function Header() {
  const session = await auth.api.getSession({ headers: await headers() })
  return (
    <header className="relative z-20 shrink-0 border-b bg-background">
      <div className="flex h-14 w-full items-center justify-between px-3 sm:px-6">
        <Link href="/" className="font-heading font-bold sm:text-lg">
          DevRoadmap
        </Link>
        <nav className="flex items-center gap-2" aria-label="Main">
          <Link
            href="/roadmaps"
            className="mr-1 text-sm font-medium text-muted-foreground hover:text-foreground sm:mr-3"
          >
            Roadmaps
          </Link>
          {!session && <ModeToggle />}
          <AccountMenu user={session ? { name: session.user.name } : null} />
        </nav>
      </div>
    </header>
  )
}
