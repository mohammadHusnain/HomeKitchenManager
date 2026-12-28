// The only file that talks to SQLite. Every value goes in through a "?", never inside the SQL text.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from '../config.js'

mkdirSync(config.dataDir, { recursive: true })
// If another process is writing, wait up to 5 seconds for it.
const db = new DatabaseSync(join(config.dataDir, 'kitchen.db'), { timeout: 5000 })
db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))

/** A database from an older version gets the column that is missing. Everything in it stays. */
function addColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name)
  if (!columns.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
}
addColumn('dishes', 'photo', "TEXT NOT NULL DEFAULT ''")
addColumn('kitchens', 'is_demo', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))')

const prepared = new Map()
const prepare = (sql) => {
  if (!prepared.has(sql)) prepared.set(sql, db.prepare(sql))
  return prepared.get(sql)
}

export const one = (sql, ...values) => prepare(sql).get(...values)
export const all = (sql, ...values) => prepare(sql).all(...values)
/** Returns { changes, lastInsertRowid }. */
export const run = (sql, ...values) => prepare(sql).run(...values)

/**
 * Everything inside happens completely or not at all.
 * IMMEDIATE takes the right to write at the start, so nobody can change what we just checked.
 */
export function transaction(work) {
  if (db.isTransaction) return work()
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export const closeDatabase = () => db.close()
