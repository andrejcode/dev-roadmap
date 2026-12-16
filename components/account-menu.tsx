'use client'

import {
  CircleAlert,
  CircleUserRound,
  LogIn,
  LogOut,
  Map,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { ThemePicker } from './mode-toggle'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { authClient } from '@/lib/auth-client'

export function AccountMenu({ user }: { user: { name: string } | null }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    setPending(true)
    setError('')
    try {
      const result = await authClient.signOut()
      if (result.error) {
        throw new Error('Unable to sign out.')
      }
      router.push('/roadmaps')
      router.refresh()
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setPending(false)
    }
  }

  if (!user) {
    return (
      <Link href="/sign-in" className={buttonVariants({ size: 'sm' })}>
        <LogIn data-icon="inline-start" className="max-[380px]:hidden" />
        Sign in
      </Link>
    )
  }
  return (
    <div className="relative flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={pending}
          render={
            <Button
              size="icon"
              variant="outline"
              title="Profile menu"
              aria-label="Profile menu"
            />
          }
        >
          <CircleUserRound aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-48 max-w-[calc(100vw-2rem)]"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="wrap-break-word">
              {user.name}
            </DropdownMenuLabel>
            <DropdownMenuItem render={<Link href="/roadmaps?view=mine" />}>
              <Map aria-hidden="true" />
              My roadmaps
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={pending}
              onClick={() => {
                void signOut()
              }}
            >
              <LogOut aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <ThemePicker />
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <div className="absolute top-full right-0 mt-2 w-72 max-w-[calc(100vw-2rem)]">
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
            <AlertAction>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Dismiss sign-out error"
                title="Dismiss sign-out error"
                onClick={() => setError('')}
              >
                <X />
              </Button>
            </AlertAction>
          </Alert>
        </div>
      )}
    </div>
  )
}
