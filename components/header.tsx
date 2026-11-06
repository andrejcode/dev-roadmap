import Link from 'next/link'
import { headers } from 'next/headers'

import { auth } from '@/lib/auth'

import { AccountMenu } from './account-menu'
import { ModeToggle } from './mode-toggle'

export async function Header() {
  const session = await auth.api.getSession({ headers: await headers() })
  return (
    <header className="relative z-20 shrink-0 border-b bg-background">
      <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-heading text-lg font-bold">
          DevRoadmap
        </Link>

        <div className="flex items-center gap-2">
          <ModeToggle />
          <AccountMenu user={session ? { name: session.user.name } : null} />
        </div>
      </div>
    </header>
  )
}
