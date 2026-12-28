// Brings a database from an older version up to date. Everything in it stays.
import { existsSync } from 'node:fs'

const columnsOf = (db, table) => db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name)
const sqlOf = (db, table) => db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)?.sql ?? null

function addColumn(db, table, column, definition) {
  if (!columnsOf(db, table).includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
}

/**
 * SQLite cannot change the rule of a column, such as the list of roles. So these tables are made again and their rows are copied.
 * tables: { orders: { reference: 'a value for the column that the old table did not have' } }
 */
function rebuild(db, schema, tables) {
  for (const table of Object.keys(tables)) {
    db.exec(`ALTER TABLE ${table} RENAME TO ${table}_old`)
    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL").all(`${table}_old`)
    for (const { name } of indexes) db.exec(`DROP INDEX ${name}`)
  }
  db.exec(schema)
  for (const [table, extra] of Object.entries(tables)) {
    const kept = columnsOf(db, `${table}_old`)
    db.exec(`INSERT INTO ${table} (${[...kept, ...Object.keys(extra)].join(', ')}) SELECT ${[...kept, ...Object.values(extra)].join(', ')} FROM ${table}_old`)
    db.exec(`DROP TABLE ${table}_old`)
  }
}

/** Places came later than these tables. */
function addPlaces(db) {
  for (const table of ['kitchens', 'orders', 'customer_addresses']) if (sqlOf(db, table)) addColumn(db, table, 'place', "TEXT NOT NULL DEFAULT ''")
  if (sqlOf(db, 'kitchens')) addColumn(db, 'kitchens', 'delivery_km', 'INTEGER NOT NULL DEFAULT 10 CHECK (delivery_km > 0)')
}

/** Creates the tables of a new database, or changes an older one. All of it happens, or nothing. */
export function prepareDatabase(db, schema, file) {
  const isOlder = () => {
    const users = sqlOf(db, 'users')
    return users !== null && !users.includes("'customer'")
  }
  if (isOlder()) {
    const copy = file.replace(/\.db$/, '-before-customer-portal.db')
    if (!existsSync(copy)) db.prepare('VACUUM INTO ?').run(copy)
  }
  // While a table is replaced, the links to it must not be checked or renamed.
  db.exec('PRAGMA foreign_keys = OFF; PRAGMA legacy_alter_table = ON; BEGIN IMMEDIATE')
  try {
    addPlaces(db)
    if (isOlder()) {
      addColumn(db, 'dishes', 'photo', "TEXT NOT NULL DEFAULT ''")
      addColumn(db, 'kitchens', 'is_demo', 'INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))')
      rebuild(db, schema, { users: {}, orders: { reference: "'HK-' || upper(hex(randomblob(4)))" } })
      // The older version did not save when an order changed. Only its first moment is known.
      db.exec("INSERT INTO order_status_history (order_id, status, created_at) SELECT id, 'new', created_at FROM orders")
      const broken = db.prepare('PRAGMA foreign_key_check').all()
      if (broken.length > 0) throw new Error(`The database could not be brought up to date: ${broken.length} rows point to nothing.`)
    } else {
      db.exec(schema)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  } finally {
    db.exec('PRAGMA legacy_alter_table = OFF; PRAGMA foreign_keys = ON')
  }
}
