import pg from 'pg'
import { readFileSync } from 'node:fs'
if (!process.env.DATABASE_URL) throw Error('A direct DATABASE_URL is required.')
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000,
})
try {
  await client.connect()
  await client.query('BEGIN')
  await client.query(readFileSync('server/schema.sql', 'utf8'))
  await client.query('COMMIT')
  console.log('Rail schema ready')
} catch (e) {
  console.error('Migration error', e.code || e.name)
  process.exitCode = 1
} finally {
  await client.end()
}
