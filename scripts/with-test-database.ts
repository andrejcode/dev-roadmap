import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'

async function main() {
  const listener = createServer()
  const port = await new Promise<number>((resolve, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', () => {
      const address = listener.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Unable to allocate database port.'))
        return
      }
      listener.close(() => resolve(address.port))
    })
  })
  const directory = await mkdtemp(join(tmpdir(), 'dev-roadmap-test-'))
  const password = randomUUID()
  const postgres = new EmbeddedPostgres({
    databaseDir: directory,
    port,
    user: 'postgres',
    password,
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: () => {},
    postgresFlags: ['-h', '127.0.0.1'],
  })
  const env = {
    ...process.env,
    DATABASE_URL: `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`,
    BETTER_AUTH_SECRET: randomUUID() + randomUUID(),
    BETTER_AUTH_URL: 'http://127.0.0.1:3100',
    ROADMAP_INTEGRATION_TEST: 'true',
  }
  async function run(args: string[]) {
    await new Promise<void>((resolve, reject) => {
      const child = spawn('pnpm', args, { env, stdio: 'inherit' })
      child.once('error', reject)
      child.once('exit', (code) =>
        code === 0
          ? resolve()
          : reject(
              new Error(`Command failed (${code}): pnpm ${args.join(' ')}`),
            ),
      )
    })
  }
  try {
    await postgres.initialise()
    await postgres.start()
    await run(['db:migrate'])
    await run(['db:seed'])
    await run(['db:seed'])
    await run(process.argv.slice(2))
  } finally {
    await postgres.stop()
    await rm(directory, { recursive: true, force: true })
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
