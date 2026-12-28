-- The nine tables. Money is whole paisa. Running this file again changes nothing.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('owner', 'admin'))
) STRICT;

CREATE TABLE IF NOT EXISTS kitchens (
  id                 INTEGER PRIMARY KEY,
  owner_id           INTEGER NOT NULL UNIQUE REFERENCES users(id),
  name               TEXT NOT NULL,
  slug               TEXT NOT NULL UNIQUE,
  phone              TEXT NOT NULL DEFAULT '',
  area               TEXT NOT NULL DEFAULT '',
  delivery_fee_paisa INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_paisa >= 0),
  closing_time       TEXT NOT NULL DEFAULT '21:00' CHECK (closing_time GLOB '[0-2][0-9]:[0-5][0-9]'),
  menu_theme         TEXT NOT NULL DEFAULT 'aubergine'
                     CHECK (menu_theme IN ('aubergine', 'coriander', 'indigo', 'brick', 'teal', 'charcoal')),
  plan               TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  is_active          INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_demo            INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))
) STRICT;

CREATE TABLE IF NOT EXISTS ingredients (
  id               INTEGER PRIMARY KEY,
  kitchen_id       INTEGER NOT NULL REFERENCES kitchens(id),
  name             TEXT NOT NULL COLLATE NOCASE,
  unit             TEXT NOT NULL CHECK (unit IN ('kg', 'gram', 'litre', 'ml', 'piece', 'dozen', 'pack')),
  unit_price_paisa INTEGER NOT NULL CHECK (unit_price_paisa >= 0),
  is_hidden        INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS ingredients_visible_name ON ingredients (kitchen_id, name) WHERE is_hidden = 0;

CREATE TABLE IF NOT EXISTS dishes (
  id                   INTEGER PRIMARY KEY,
  kitchen_id           INTEGER NOT NULL REFERENCES kitchens(id),
  name                 TEXT NOT NULL COLLATE NOCASE,
  category             TEXT NOT NULL CHECK (category IN ('rice', 'curry', 'barbecue', 'bread', 'sweets', 'drinks')),
  description          TEXT NOT NULL DEFAULT '',
  photo                TEXT NOT NULL DEFAULT '',
  price_paisa          INTEGER NOT NULL CHECK (price_paisa > 0),
  portions_per_batch   INTEGER NOT NULL CHECK (portions_per_batch > 0),
  packaging_cost_paisa INTEGER NOT NULL DEFAULT 0 CHECK (packaging_cost_paisa >= 0),
  other_cost_paisa     INTEGER NOT NULL DEFAULT 0 CHECK (other_cost_paisa >= 0),
  is_hidden            INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS dishes_visible_name ON dishes (kitchen_id, name) WHERE is_hidden = 0;

CREATE TABLE IF NOT EXISTS recipe_items (
  id            INTEGER PRIMARY KEY,
  dish_id       INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  quantity      REAL NOT NULL CHECK (quantity > 0),
  UNIQUE (dish_id, ingredient_id)
) STRICT;
CREATE INDEX IF NOT EXISTS recipe_items_ingredient ON recipe_items (ingredient_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id            INTEGER PRIMARY KEY,
  kitchen_id    INTEGER NOT NULL REFERENCES kitchens(id),
  dish_id       INTEGER NOT NULL REFERENCES dishes(id),
  menu_date     TEXT NOT NULL CHECK (menu_date IS date(menu_date)),
  portion_limit INTEGER NOT NULL CHECK (portion_limit >= 0),
  UNIQUE (dish_id, menu_date)
) STRICT;
CREATE INDEX IF NOT EXISTS menu_items_kitchen_date ON menu_items (kitchen_id, menu_date);

CREATE TABLE IF NOT EXISTS orders (
  id                 INTEGER PRIMARY KEY,
  kitchen_id         INTEGER NOT NULL REFERENCES kitchens(id),
  tracking_code      TEXT NOT NULL UNIQUE,
  customer_name      TEXT NOT NULL,
  phone              TEXT NOT NULL,
  address            TEXT NOT NULL,
  delivery_date      TEXT NOT NULL CHECK (delivery_date IS date(delivery_date)),
  status             TEXT NOT NULL DEFAULT 'new'
                     CHECK (status IN ('new', 'accepted', 'cooking', 'ready', 'delivered', 'rejected', 'cancelled')),
  payment_status     TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid')),
  delivery_fee_paisa INTEGER NOT NULL CHECK (delivery_fee_paisa >= 0),
  total_paisa        INTEGER NOT NULL CHECK (total_paisa >= 0),
  created_at         TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS orders_kitchen_delivery ON orders (kitchen_id, delivery_date);
CREATE INDEX IF NOT EXISTS orders_kitchen_created ON orders (kitchen_id, created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id                INTEGER PRIMARY KEY,
  order_id          INTEGER NOT NULL REFERENCES orders(id),
  menu_item_id      INTEGER NOT NULL REFERENCES menu_items(id),
  dish_name         TEXT NOT NULL,
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  saved_price_paisa INTEGER NOT NULL CHECK (saved_price_paisa > 0),
  saved_cost_paisa  INTEGER NOT NULL CHECK (saved_cost_paisa >= 0),
  UNIQUE (order_id, menu_item_id)
) STRICT;
CREATE INDEX IF NOT EXISTS order_items_menu_item ON order_items (menu_item_id);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
