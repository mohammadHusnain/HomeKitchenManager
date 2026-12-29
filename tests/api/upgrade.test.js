// An older database, with its orders, becomes one of today's version and loses nothing.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { expect, test } from 'vitest'
import { prepareDatabase } from '../../backend/src/db/upgrade.js'

const schema = readFileSync('backend/src/db/schema.sql', 'utf8')
const oldSchema = `
  CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL COLLATE NOCASE UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('owner', 'admin'))) STRICT;
  CREATE TABLE kitchens (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL UNIQUE REFERENCES users(id), name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, phone TEXT NOT NULL DEFAULT '', area TEXT NOT NULL DEFAULT '',
    delivery_fee_paisa INTEGER NOT NULL DEFAULT 0, closing_time TEXT NOT NULL DEFAULT '21:00', menu_theme TEXT NOT NULL DEFAULT 'aubergine', plan TEXT NOT NULL DEFAULT 'free', is_active INTEGER NOT NULL DEFAULT 1) STRICT;
  CREATE TABLE dishes (id INTEGER PRIMARY KEY, kitchen_id INTEGER NOT NULL REFERENCES kitchens(id), name TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price_paisa INTEGER NOT NULL,
    portions_per_batch INTEGER NOT NULL, packaging_cost_paisa INTEGER NOT NULL DEFAULT 0, other_cost_paisa INTEGER NOT NULL DEFAULT 0, is_hidden INTEGER NOT NULL DEFAULT 0) STRICT;
  CREATE TABLE menu_items (id INTEGER PRIMARY KEY, kitchen_id INTEGER NOT NULL REFERENCES kitchens(id), dish_id INTEGER NOT NULL REFERENCES dishes(id), menu_date TEXT NOT NULL, portion_limit INTEGER NOT NULL, UNIQUE (dish_id, menu_date)) STRICT;
  CREATE TABLE orders (id INTEGER PRIMARY KEY, kitchen_id INTEGER NOT NULL REFERENCES kitchens(id), tracking_code TEXT NOT NULL UNIQUE, customer_name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, delivery_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'accepted', 'cooking', 'ready', 'delivered', 'rejected', 'cancelled')), payment_status TEXT NOT NULL DEFAULT 'unpaid', delivery_fee_paisa INTEGER NOT NULL, total_paisa INTEGER NOT NULL, created_at TEXT NOT NULL) STRICT;
  CREATE INDEX orders_kitchen_delivery ON orders (kitchen_id, delivery_date);
  CREATE TABLE order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), menu_item_id INTEGER NOT NULL REFERENCES menu_items(id), dish_name TEXT NOT NULL, quantity INTEGER NOT NULL, saved_price_paisa INTEGER NOT NULL, saved_cost_paisa INTEGER NOT NULL) STRICT;
  INSERT INTO users VALUES (1, 'Ayesha', 'ayesha@example.com', 'hash', 'owner');
  INSERT INTO kitchens (id, owner_id, name, slug) VALUES (1, 1, 'K', 'k');
  INSERT INTO dishes (id, kitchen_id, name, category, price_paisa, portions_per_batch) VALUES (1, 1, 'Biryani', 'rice', 40000, 10);
  INSERT INTO menu_items VALUES (1, 1, 1, '2026-12-30', 20);
  INSERT INTO orders VALUES (7, 1, 'code-a', 'Hina', '+92', 'Street', '2026-12-30', 'ready', 'paid', 100, 40100, '2026-12-28T05:00:00.000Z'), (9, 1, 'code-b', 'Sana', '+92', 'Street', '2026-12-30', 'new', 'unpaid', 0, 40000, '2026-12-28T06:00:00.000Z');
  INSERT INTO order_items VALUES (1, 7, 1, 'Biryani', 1, 40000, 26500), (2, 9, 1, 'Biryani', 1, 40000, 26500);`

function oldDatabase(name) {
  const file = join(process.env.DATA_DIR, `${name}.db`)
  const db = new DatabaseSync(file)
  db.exec(oldSchema)
  return { db, file, copy: join(process.env.DATA_DIR, `${name}-before-customer-portal.db`) }
}
const sqlOf = (db) => db.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all().map((row) => ({ ...row }))

test('every row stays, the new rules work, and a copy of the old file is kept', () => {
  const { db, file, copy } = oldDatabase('old')
  prepareDatabase(db, schema, file)
  const orders = db.prepare('SELECT * FROM orders ORDER BY id').all()
  expect(orders).toMatchObject([{ id: 7, tracking_code: 'code-a', status: 'ready', total_paisa: 40100, customer_id: null, instructions: '' }, { id: 9, status: 'new' }])
  expect(orders[0].reference).toMatch(/^HK-[0-9A-F]{8}$/)
  expect(orders[0].reference).not.toBe(orders[1].reference)
  expect(db.prepare('SELECT COUNT(*) AS count FROM order_items i JOIN orders o ON o.id = i.order_id').get().count).toBe(2)
  expect(db.prepare('SELECT order_id, status FROM order_status_history ORDER BY id').all()).toMatchObject([{ order_id: 7, status: 'new' }, { order_id: 9, status: 'new' }])

  db.exec("UPDATE orders SET status = 'on_the_way' WHERE id = 7; INSERT INTO users (name, email, role) VALUES ('C', 'c@example.com', 'customer')")
  expect(() => db.exec('DELETE FROM orders WHERE id = 7')).toThrow(/FOREIGN KEY/)
  expect(() => db.exec("INSERT INTO users (name, email, role) VALUES ('C', 'd@example.com', 'boss')")).toThrow(/CHECK/)

  const old = new DatabaseSync(copy)
  expect(old.prepare('SELECT COUNT(*) AS count FROM orders').get().count).toBe(2)
  old.close()

  // A second start changes nothing.
  const before = sqlOf(db)
  prepareDatabase(db, schema, file)
  expect(sqlOf(db)).toEqual(before)
  expect(db.prepare('SELECT status FROM orders WHERE id = 7').get().status).toBe('on_the_way')
  db.close()
})

test('an upgraded database has the same tables and indexes as a new one', () => {
  const { db, file } = oldDatabase('compare')
  prepareDatabase(db, schema, file)
  const fresh = new DatabaseSync(':memory:')
  prepareDatabase(fresh, schema, ':memory:')
  expect(sqlOf(db).map((row) => row.name)).toEqual(sqlOf(fresh).map((row) => row.name))
  const columns = (database, table) => database.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name).sort()
  for (const table of ['users', 'orders', 'dishes', 'kitchens']) expect(columns(db, table)).toEqual(columns(fresh, table))
  db.close(); fresh.close()
})

test('when something goes wrong, the old database stays as it was', () => {
  const { db, file, copy } = oldDatabase('broken')
  const before = sqlOf(db)
  expect(() => prepareDatabase(db, `${schema}\nCREATE TABLE broken (`, file)).toThrow()
  expect(sqlOf(db)).toEqual(before)
  expect(db.prepare('SELECT COUNT(*) AS count FROM orders').get().count).toBe(2)
  expect(existsSync(copy)).toBe(true)
  db.close()
})

test('a database from before the riders keeps every row, and its messages and history go on', () => {
  const file = join(process.env.DATA_DIR, 'portal.db')
  const db = new DatabaseSync(file)
  // The file is the schema as it was then.
  db.exec(readFileSync('tests/api/schema-before-riders.sql', 'utf8'))
  db.exec(`
    INSERT INTO users (id, name, email, role) VALUES (1, 'Ayesha', 'a@example.com', 'owner'), (2, 'Hina', 'h@example.com', 'customer');
    INSERT INTO kitchens (id, owner_id, name, slug) VALUES (1, 1, 'K', 'k');
    INSERT INTO orders (id, kitchen_id, tracking_code, reference, customer_id, customer_name, phone, address, delivery_date, status, delivery_fee_paisa, total_paisa, created_at) VALUES (7, 1, 'c', 'HK-1', 2, 'Hina', '+92', 'Street', '2026-12-30', 'ready', 0, 100, '2026-12-28T05:00:00.000Z');
    INSERT INTO order_status_history (order_id, status, created_at) VALUES (7, 'new', '2026-12-28T05:00:00.000Z'), (7, 'ready', '2026-12-28T06:00:00.000Z');
    INSERT INTO conversations (id, kind, customer_id, kitchen_id, order_id) VALUES (3, 'order', 2, 1, 7);
    INSERT INTO chat_messages (conversation_id, sender_id, side, client_id, body, created_at) VALUES (3, 2, 'customer', 'client-1', 'Salam', '2026-12-28T05:00:00.000Z');`)
  prepareDatabase(db, schema, file)
  expect(existsSync(join(process.env.DATA_DIR, 'portal-before-riders.db'))).toBe(true)
  expect(db.prepare('SELECT status, reference FROM orders').get()).toMatchObject({ status: 'ready', reference: 'HK-1' })
  expect(db.prepare('SELECT m.body, c.order_id FROM chat_messages m JOIN conversations c ON c.id = m.conversation_id').get()).toMatchObject({ body: 'Salam', order_id: 7 })
  expect(db.prepare('SELECT event, actor_role, created_at FROM order_events ORDER BY id').all()).toMatchObject([{ event: 'new', actor_role: 'system' }, { event: 'ready', created_at: '2026-12-28T06:00:00.000Z' }])
  db.exec("UPDATE orders SET status = 'failed'; INSERT INTO users (id, name, email, role) VALUES (3, 'R', 'r@example.com', 'rider'); INSERT INTO riders (user_id, city) VALUES (3, 'shahkot')")

  const fresh = new DatabaseSync(':memory:')
  prepareDatabase(fresh, schema, ':memory:')
  expect(sqlOf(db).map((row) => row.name)).toEqual(sqlOf(fresh).map((row) => row.name))
  const after = sqlOf(db)
  prepareDatabase(db, schema, file)
  expect(sqlOf(db)).toEqual(after)
  expect(db.prepare('SELECT COUNT(*) AS count FROM order_events').get().count).toBe(2)
  db.close(); fresh.close()
})
