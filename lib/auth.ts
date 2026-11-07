import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { nextCookies } from 'better-auth/next-js'

import { passwordSchema, signUpSchema } from './auth-validation'
import { authPool } from '@/prisma/db'

export const auth = betterAuth({
  appName: 'DevRoadmap',
  database: authPool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  rateLimit: { enabled: true, storage: 'database', modelName: 'rate_limit' },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      const result =
        context.path === '/sign-up/email'
          ? signUpSchema.safeParse(context.body)
          : ['/change-password', '/set-password', '/reset-password'].includes(
                context.path,
              )
            ? passwordSchema.safeParse(context.body?.newPassword)
            : null
      if (result && !result.success) {
        throw new APIError('BAD_REQUEST', {
          code: 'VALIDATION_ERROR',
          message: result.error.issues[0].message,
        })
      }
    }),
  },
  plugins: [nextCookies()],
})
