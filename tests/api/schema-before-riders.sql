-- All tables. Money is whole paisa. Running this file again changes nothing. Older databases: see upgrade.js.

CREATE TABLE IF NOT EXISTS users (
  id                INTEGER PRIMARY KEY,
  name              TEXT NOT NULL,
  email             TEXT NOT NULL COLLATE NOCASE UNIQUE,
  -- Missing when a customer only uses Google.
  password_hash     TEXT,
  role              TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'customer')),
  -- Customers cannot log in before this is set.
  email_verified_at TEXT,
  google_id         TEXT UNIQUE,
  picture_url       TEXT NOT NULL DEFAULT '',
  phone             TEXT NOT NULL DEFAULT '',
  created_at        TEXT
) STRICT;

-- One row for each login. The cookie holds the token, this table only its hash.
CREATE TABLE IF NOT EXISTS sessions (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

-- Links in emails: "verify" confirms the address, "reset" sets a new password. A used link is deleted.
CREATE TABLE IF NOT EXISTS email_tokens (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  UNIQUE (user_id, purpose)
) STRICT;

CREATE TABLE IF NOT EXISTS customer_addresses (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,
  address    TEXT NOT NULL,
  -- The id of an area in shared/places.js. Empty in rows from before there were places.
  place      TEXT NOT NULL DEFAULT '',
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1))
) STRICT;
CREATE INDEX IF NOT EXISTS customer_addresses_user ON customer_addresses (user_id);

CREATE TABLE IF NOT EXISTS kitchens (
  id                 INTEGER PRIMARY KEY,
  owner_id           INTEGER NOT NULL UNIQUE REFERENCES users(id),
  name               TEXT NOT NULL,
  slug               TEXT NOT NULL UNIQUE,
  phone              TEXT NOT NULL DEFAULT '',
  -- The name of the place, for reading and searching.
  area               TEXT NOT NULL DEFAULT '',
  place              TEXT NOT NULL DEFAULT '',
  delivery_km        INTEGER NOT NULL DEFAULT 10 CHECK (delivery_km > 0),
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
  place              TEXT NOT NULL DEFAULT '',
  instructions       TEXT NOT NULL DEFAULT '',
  delivery_date      TEXT NOT NULL CHECK (delivery_date IS date(delivery_date)),
  status             TEXT NOT NULL DEFAULT 'new'
                     CHECK (status IN ('new', 'accepted', 'cooking', 'ready', 'on_the_way', 'delivered', 'rejected', 'cancelled')),
  payment_status     TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid')),
  delivery_fee_paisa INTEGER NOT NULL CHECK (delivery_fee_paisa >= 0),
  total_paisa        INTEGER NOT NULL CHECK (total_paisa >= 0),
  created_at         TEXT NOT NULL,
  -- Short and readable, for people. The tracking code stays secret.
  reference          TEXT NOT NULL UNIQUE,
  -- Missing when a guest ordered without an account.
  customer_id        INTEGER REFERENCES users(id)
) STRICT;
CREATE INDEX IF NOT EXISTS orders_customer ON orders (customer_id, id);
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

-- When an order reached each step.
CREATE TABLE IF NOT EXISTS order_status_history (
  id         INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  status     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (order_id, status)
) STRICT;

-- The cart holds no prices. They are looked up every time.
CREATE TABLE IF NOT EXISTS cart_items (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (user_id, menu_item_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS cart_items_menu_item ON cart_items (menu_item_id);

-- Every conversation has two sides: the customer and the staff. The staff is the kitchen's owner for an order, and the admin for support.
CREATE TABLE IF NOT EXISTS conversations (
  id               INTEGER PRIMARY KEY,
  kind             TEXT NOT NULL CHECK (kind IN ('support', 'kitchen', 'order')),
  customer_id      INTEGER NOT NULL REFERENCES users(id),
  kitchen_id       INTEGER REFERENCES kitchens(id),
  order_id         INTEGER UNIQUE REFERENCES orders(id),
  -- Each side has read everything up to this message.
  customer_read_id INTEGER NOT NULL DEFAULT 0,
  staff_read_id    INTEGER NOT NULL DEFAULT 0,
  last_message_id  INTEGER NOT NULL DEFAULT 0,
  CHECK ((kind <> 'support') = (kitchen_id IS NOT NULL) AND (kind = 'order') = (order_id IS NOT NULL))
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS conversations_support ON conversations (customer_id) WHERE kind = 'support';
CREATE UNIQUE INDEX IF NOT EXISTS conversations_with_kitchen ON conversations (customer_id, kitchen_id) WHERE kind = 'kitchen';
CREATE INDEX IF NOT EXISTS conversations_customer ON conversations (customer_id, last_message_id);
CREATE INDEX IF NOT EXISTS conversations_kitchen ON conversations (kitchen_id, last_message_id);

CREATE TABLE IF NOT EXISTS chat_messages (
  id              INTEGER PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id),
  sender_id       INTEGER NOT NULL REFERENCES users(id),
  side            TEXT NOT NULL CHECK (side IN ('customer', 'staff')),
  -- Made by the browser. Sending the same message twice saves it once.
  client_id       TEXT NOT NULL,
  body            TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  UNIQUE (sender_id, client_id)
) STRICT;
CREATE INDEX IF NOT EXISTS chat_messages_conversation ON chat_messages (conversation_id, id);

CREATE TABLE IF NOT EXISTS notifications (
  id              INTEGER PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text            TEXT NOT NULL,
  order_id        INTEGER REFERENCES orders(id),
  conversation_id INTEGER REFERENCES conversations(id),
  created_at      TEXT NOT NULL,
  is_read         INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1))
) STRICT;
CREATE INDEX IF NOT EXISTS notifications_user ON notifications (user_id, id);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
