// The only file that talks to SQLite. Every value goes in through a "?", never inside the SQL text.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from '../config.js'
import { prepareDatabase } from './upgrade.js'

mkdirSync(config.dataDir, { recursive: true })
const file = join(config.dataDir, 'kitchen.db')
// If another process is writing, wait up to 5 seconds for it.
const db = new DatabaseSync(file, { timeout: 5000 })
db.exec('PRAGMA journal_mode = WAL')
prepareDatabase(db, readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'), file)

const prepared = new Map()
const prepare = (sql) => {
  if (!prepared.has(sql)) prepared.set(sql, db.prepare(sql))
  return prepared.get(sql)
}

export const one = (sql, ...values) => prepare(sql).get(...values)
export const all = (sql, ...values) => prepare(sql).all(...values)
/** Returns { changes, lastInsertRowid }. */
export const run = (sql, ...values) => prepare(sql).run(...values)

let waiting = []
/** Runs the work once everything is really saved. Live events use this, so nobody hears about something that was undone. */
export function afterSaving(work) {
  if (db.isTransaction) waiting.push(work)
  else work()
}

/**
 * Everything inside happens completely or not at all.
 * IMMEDIATE takes the right to write at the start, so nobody can change what we just checked.
 */
export function transaction(work) {
  if (db.isTransaction) return work()
  db.exec('BEGIN IMMEDIATE')
  let result
  try {
    result = work()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    waiting = []
    throw error
  }
  const ready = waiting
  waiting = []
  for (const next of ready) next()
  return result
}

export const closeDatabase = () => db.close()
