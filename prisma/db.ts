import 'dotenv/config'
import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import { Pool } from 'pg'

import type { Contract } from './contract.d'
import contractJson from './contract.json' with { type: 'json' }

export const contract = contractFromJson<Contract>(contractJson)

const database = globalThis as typeof globalThis & {
  roadmapDb?: ReturnType<typeof createDatabase>
  authPool?: Pool
}

function createDatabase() {
  return postgres({ contract, url: process.env['DATABASE_URL']! })
}

export const db = database.roadmapDb ?? createDatabase()
export const authPool =
  database.authPool ??
  new Pool({
    connectionString: process.env['DATABASE_URL'],
    max: 5,
  })

if (process.env.NODE_ENV !== 'production') {
  database.roadmapDb = db
  database.authPool = authPool
}
