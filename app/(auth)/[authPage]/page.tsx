import { notFound } from 'next/navigation'

import { AuthForm, type AuthPage } from '@/components/auth-form'
import { safeReturnPath } from '@/lib/auth-navigation'

const pages = ['sign-in', 'sign-up'] as const

export default async function AuthenticationPage({
  params,
  searchParams,
}: {
  params: Promise<{ authPage: string }>
  searchParams: Promise<{ next?: string }>
}) {
  const { authPage } = await params
  if (!pages.some((page) => page === authPage)) {
    notFound()
  }
  const query = await searchParams
  return (
    <main className="w-full flex-1 px-4 sm:px-6">
      <AuthForm mode={authPage as AuthPage} next={safeReturnPath(query.next)} />
    </main>
  )
}
