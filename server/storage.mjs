import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export function sqlite(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(dir, 'league.sqlite'))
  db.exec('PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL;')
  db.exec(readFileSync('server/schema.sql', 'utf8'))
  if (
    !db
      .prepare(
        "SELECT name FROM pragma_table_info('games') WHERE name='spectator'",
      )
      .get()
  )
    db.exec(
      'ALTER TABLE games ADD COLUMN spectator TEXT; ALTER TABLE games ADD COLUMN revision INTEGER NOT NULL DEFAULT 0; CREATE UNIQUE INDEX by_spectator ON games(spectator);',
    )
  const ops = {
    query: (sql, ...args) => db.prepare(sql).get(...args),
    list: (sql, ...args) => db.prepare(sql).all(...args),
    write: (sql, ...args) => db.prepare(sql).run(...args),
    lock: '',
    ownerLock: () => {},
  }
  // Serialize asynchronous continuations on a single local connection.
  let queue = Promise.resolve()
  return {
    close: () => db.close(),
    read: (sql, ...args) => queue.then(() => ops.list(sql, ...args)),
    tx(fn) {
      const task = queue.then(async () => {
        db.exec('BEGIN IMMEDIATE')
        try {
          const value = await fn(ops)
          db.exec('COMMIT')
          return value
        } catch (e) {
          db.exec('ROLLBACK')
          throw e
        }
      })
      queue = task.catch(() => {})
      return task
    },
  }
}
export function postgres(connectionString) {
  const poolReady = Promise.all([
    import('pg'),
    import('@vercel/functions'),
  ]).then(([pg, { attachDatabasePool }]) => {
    const pool = new pg.default.Pool({
      connectionString,
      max: 4,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 10000,
    })
    pool.on('error', () => console.error('Idle database connection closed'))
    if (process.env.VERCEL) attachDatabasePool(pool)
    return pool
  })
  return {
    close: async () => (await poolReady).end(),
    async read(sql, ...args) {
      let i = 0
      return (
        await (
          await poolReady
        ).query(
          sql.replace(/\?/g, () => '$' + ++i),
          args,
        )
      ).rows
    },
    async tx(fn) {
      const client = await (await poolReady).connect()
      const execute = async (sql, ...args) => {
        let i = 0
        return (
          await client.query(
            sql.replace(/\?/g, () => '$' + ++i),
            args,
          )
        ).rows
      }
      try {
        await client.query('BEGIN')
        const value = await fn({
          query: async (...args) => (await execute(...args))[0],
          list: execute,
          write: execute,
          lock: ' FOR UPDATE',
          ownerLock: (owner) =>
            execute('SELECT pg_advisory_xact_lock(hashtext(?))', owner),
        })
        await client.query('COMMIT')
        return value
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {})
        throw error
      } finally {
        client.release()
      }
    },
  }
}
