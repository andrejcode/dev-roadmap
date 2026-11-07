import { expect, type Page } from '@playwright/test'
import { hashPassword } from 'better-auth/crypto'
import { randomInt, randomUUID } from 'node:crypto'
import { Pool } from 'pg'

export async function createLearner(page: Page, name = 'Test Learner') {
  if (process.env.ROADMAP_INTEGRATION_TEST !== 'true') {
    throw new Error(
      'Run browser tests with pnpm test:e2e against an isolated database.',
    )
  }
  const id = randomUUID()
  const email = `${id}@example.com`
  const password = 'browser-test-password-12345'
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    await pool.query(
      'INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") VALUES ($1, $2, $3, false, now(), now())',
      [id, name, email],
    )
    await pool.query(
      'INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, now(), now())',
      [randomUUID(), id, 'credential', id, await hashPassword(password)],
    )
  } finally {
    await pool.end()
  }
  await page.context().setExtraHTTPHeaders({
    'x-forwarded-for': `10.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`,
  })
  return { email, password }
}

export async function signInAndFork(page: Page, sourceId: string) {
  const credentials = await createLearner(page)
  const origin = process.env.BETTER_AUTH_URL!
  const login = await page.request.post('/api/auth/sign-in/email', {
    data: credentials,
    headers: { origin },
  })
  expect(login.ok(), await login.text()).toBe(true)
  const fork = await page.request.post(`/api/roadmaps/${sourceId}`, {
    data: { visibility: 'private' },
    headers: { origin },
  })
  expect(fork.ok(), await fork.text()).toBe(true)
  const { id } = (await fork.json()) as { id: string }
  await page.goto(`/roadmaps/${id}`)
  return id
}
