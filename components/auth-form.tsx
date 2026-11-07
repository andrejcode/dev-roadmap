'use client'

import { LogIn, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { authClient } from '@/lib/auth-client'
import { safeReturnPath } from '@/lib/auth-navigation'
import {
  PASSWORD_REQUIREMENTS,
  signInSchema,
  signUpSchema,
  type AuthField,
} from '@/lib/auth-validation'

export type AuthPage = 'sign-in' | 'sign-up'

export const AUTH_TITLES: Record<AuthPage, string> = {
  'sign-in': 'Sign in',
  'sign-up': 'Create an account',
}

export function AuthForm({ mode, next }: { mode: AuthPage; next: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<AuthField, string>>
  >({})
  const returnPath = safeReturnPath(next)
  const query = `?next=${encodeURIComponent(returnPath)}`

  async function submit(form: HTMLFormElement) {
    if (pending) {
      return
    }
    setError('')
    const formData = new FormData(form)
    const schema = mode === 'sign-in' ? signInSchema : signUpSchema
    const result = schema.safeParse(Object.fromEntries(formData))
    if (!result.success) {
      const errors: Partial<Record<AuthField, string>> = {}
      for (const issue of result.error.issues) {
        const field = issue.path[0]
        if (
          (field === 'name' || field === 'email' || field === 'password') &&
          !errors[field]
        ) {
          errors[field] = issue.message
        }
      }
      setFieldErrors(errors)
      const firstField = result.error.issues[0]?.path[0]
      const input =
        typeof firstField === 'string'
          ? form.elements.namedItem(firstField)
          : null
      if (input instanceof HTMLElement) {
        input.focus()
      }
      return
    }
    setFieldErrors({})
    setPending(true)
    try {
      const { email, password } = result.data
      const callbackURL = new URL(returnPath, window.location.origin).href
      if (mode === 'sign-in') {
        const result = await authClient.signIn.email({
          email,
          password,
          callbackURL,
        })
        if (result.error) {
          throw new Error(result.error.message ?? 'Unable to sign in.')
        }
      } else {
        const result = await authClient.signUp.email({
          email,
          password,
          name: String(formData.get('name') ?? '').trim(),
          callbackURL,
        })
        if (result.error) {
          throw new Error(result.error.message ?? 'Unable to create account.')
        }
      }
      router.push(returnPath)
      router.refresh()
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-sm flex-col gap-6 py-10 sm:py-16">
      <h1 className="font-heading text-2xl font-semibold">
        {AUTH_TITLES[mode]}
      </h1>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit(event.currentTarget)
        }}
      >
        <FieldGroup>
          {mode === 'sign-up' && (
            <Field data-invalid={Boolean(fieldErrors.name)}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                disabled={pending}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
              />
              {fieldErrors.name && (
                <FieldError id="name-error">{fieldErrors.name}</FieldError>
              )}
            </Field>
          )}
          <Field data-invalid={Boolean(fieldErrors.email)}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldErrors.email && (
              <FieldError id="email-error">{fieldErrors.email}</FieldError>
            )}
          </Field>
          <Field data-invalid={Boolean(fieldErrors.password)}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={
                mode === 'sign-in' ? 'current-password' : 'new-password'
              }
              required
              minLength={mode === 'sign-in' ? 1 : 12}
              maxLength={128}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                [
                  mode === 'sign-up' ? 'password-description' : '',
                  fieldErrors.password ? 'password-error' : '',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
            />
            {mode === 'sign-up' && (
              <FieldDescription id="password-description">
                {PASSWORD_REQUIREMENTS}
              </FieldDescription>
            )}
            {fieldErrors.password && (
              <FieldError id="password-error">
                {fieldErrors.password}
              </FieldError>
            )}
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <Button type="submit" disabled={pending}>
            {mode === 'sign-up' ? (
              <UserPlus data-icon="inline-start" />
            ) : (
              <LogIn data-icon="inline-start" />
            )}
            {pending ? 'Please wait...' : AUTH_TITLES[mode]}
          </Button>
        </FieldGroup>
      </form>
      <nav
        className="flex flex-wrap gap-4 text-sm"
        aria-label="Account navigation"
      >
        {mode !== 'sign-in' && (
          <Link
            className="underline underline-offset-4"
            href={`/sign-in${query}`}
          >
            Sign in
          </Link>
        )}
        {mode === 'sign-in' && (
          <Link
            className="underline underline-offset-4"
            href={`/sign-up${query}`}
          >
            Create an account
          </Link>
        )}
      </nav>
    </section>
  )
}
