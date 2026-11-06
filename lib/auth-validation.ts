import { z } from 'zod'

export const PASSWORD_REQUIREMENTS =
  'Use 12 to 128 characters with uppercase and lowercase letters, a number, and a symbol.'

export const passwordSchema = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .max(128, 'Use no more than 128 characters.')
  .regex(/[A-Z]/, 'Add at least one uppercase letter.')
  .regex(/[a-z]/, 'Add at least one lowercase letter.')
  .regex(/[0-9]/, 'Add at least one number.')
  .regex(/[^A-Za-z0-9\s]/, 'Add at least one symbol.')

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'Use no more than 254 characters.')
    .pipe(z.email('Enter a valid email address.')),
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(128, 'Use no more than 128 characters.'),
})

export const signUpSchema = signInSchema.extend({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100, 'Use no more than 100 characters.'),
  password: passwordSchema,
})

export type AuthField = keyof z.infer<typeof signUpSchema>
