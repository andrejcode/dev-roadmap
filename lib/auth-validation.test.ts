import { describe, expect, it } from 'vitest'

import { passwordSchema, signInSchema, signUpSchema } from './auth-validation'

describe('new password policy', () => {
  it.each([
    ['Abcdef1234!', 'Use at least 12 characters.'],
    ['a'.repeat(129), 'Use no more than 128 characters.'],
    ['lowercase-password-123!', 'Add at least one uppercase letter.'],
    ['UPPERCASE-PASSWORD-123!', 'Add at least one lowercase letter.'],
    ['Password-without-digits!', 'Add at least one number.'],
    ['PasswordWithoutSymbols123', 'Add at least one symbol.'],
    ['Password With Spaces 123', 'Add at least one symbol.'],
  ])(
    'rejects invalid passwords with a specific message',
    (password, message) => {
      const result = passwordSchema.safeParse(password)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(message)
      }
    },
  )

  it.each([
    'Abcdefgh123!',
    `Abc1!${'x'.repeat(123)}`,
    'A long passphrase 123!',
  ])('accepts valid passwords within the length boundaries', (password) => {
    expect(passwordSchema.parse(password)).toBe(password)
  })
})

describe('credential validation', () => {
  it('does not impose the new password policy when signing in', () => {
    expect(
      signInSchema.parse({
        email: ' person@example.com ',
        password: 'legacy-password',
      }),
    ).toEqual({
      email: 'person@example.com',
      password: 'legacy-password',
    })
  })

  it.each(['', 'not-an-email', 'person@', '@example.com'])(
    'rejects invalid email addresses: %s',
    (email) => {
      expect(
        signInSchema.safeParse({ email, password: 'legacy-password' }).success,
      ).toBe(false)
    },
  )

  it('rejects missing sign-in fields', () => {
    const result = signInSchema.safeParse({ email: '', password: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual([
        'email',
        'password',
      ])
    }
  })

  it('requires a nonblank name for signup and trims names without trimming passwords', () => {
    const credentials = {
      email: 'person@example.com',
      password: ' Password123! ',
    }
    expect(
      signUpSchema.safeParse({ ...credentials, name: '   ' }).success,
    ).toBe(false)
    expect(signUpSchema.parse({ ...credentials, name: ' Person ' })).toEqual({
      ...credentials,
      name: 'Person',
    })
  })
})
