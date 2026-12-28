# Architecture

**New build.** The folder was empty when Stage 1 started, so there was no code to analyze.

Numbers such as D26 point to [DECISIONS.md](DECISIONS.md). Every API is described in [API_CONTRACT.md](API_CONTRACT.md).

## 1. What this was planned on

| Item | Found |
| --- | --- |
| Operating system | Windows 11 Pro |
| Node, npm | 24.14.1, 11.11.0 |
| Git | 2.53.0 |
| SQLite inside Node | 3.51.2, working |

### Tools from blueprint section 5

| Tool | In this session | If it is missing later |
| --- | --- | --- |
| 21st.dev connector | Available | Build from the design system |
| Figma connector | Available, not needed: the diagrams are Mermaid | Mermaid |
| Hallmark, Unslop and Hairline skills | Available | Section 6 of the blueprint; the checklist in Prompt 6; leave the drawing out |
| Web search | Available | Ask the user |
| Browser automation | Available | Playwright |
| Claude Docs | Available, not needed: the PRD was supplied as a PDF | `docs/PRD.md` |
| Git | Available | None |

### Package versions

Read from the npm registry on 28 December 2026. All accept Node 24.14.1. `package-lock.json` holds the exact versions.

| Part | Packages |
| --- | --- |
| Frontend | react 19.3.1, react-router 8.5.5, vite 8.4.6, tailwindcss 4.3.5, lucide-react 1.96.0, @tanstack/react-query 5.109.0, recharts 3.11.3 |
| Shared | zod 4.6.7 |
| Backend | express 5.3.0, bcryptjs 3.0.3, jsonwebtoken 9.0.3, cookie-parser 1.4.7, helmet 9.0.0, express-rate-limit 8.7.6, compression 1.8.2 (added in Stage 6, D91) |
| Development | vitest 5.1.2, supertest 7.3.2, @playwright/test 1.66.1, @axe-core/playwright 4.14.1, eslint 10.17.0, concurrently 10.1.0, sharp 0.35.6 |

## 2. How the parts fit

```mermaid
flowchart LR
  B[Browser: React pages] -->|/api requests| R[Route]
  R --> S[Service: business rules]
  S --> C[shared/costing.js]
  S --> D[Database files]
  D --> F[(One SQLite file)]
```

A route receives a request, a service applies the business rules, and the database files store the result.

```text
HomeKitchenManager-FYP/
  frontend/src/   pages, layouts, components, lib, styles, fonts, photos, film
  frontend/scripts/  prerender.js writes the public pages as ready HTML
  backend/src/    routes, middleware, services, db, lib
  shared/         costing.js, dates.js, order-status.js, photos.js, plans.js, schemas.js
  tests/          unit, api and e2e (browser) tests
  data/           SQLite file and secrets, created on first run, ignored by Git
  docs/           PRD, blueprint, decisions, reports, learning notes
  DESIGN.md       design rules (Stage 2)
```

While developing, Vite runs on port 5180 (D69) and sends `/api` requests to Express on port 3000. In production, Express serves the built frontend, so there is one address.

Every page is its own file. `lazy-pages.js` knows which files and data the first page needs, so they start together (D94).

## 3. Pages

| No. | Page | Address | Who | Purpose | Main components | APIs |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Landing | `/` | Everyone | Show the dishes that are on sale, explain the product, lead to an order or to sign up | Photo, Plate, DishDialog, Reveal, PriceBar | `GET /public/dishes` |
| 2 | How it works | `/how-it-works` | Everyone | Show the weekly routine | PublicHeader, PriceBar, OrderSteps | None |
| 3 | Pricing | `/pricing` | Everyone | Compare Free and Pro | Card, Table, Button | None |
| 4 | Contact and FAQ | `/contact` | Everyone | Answer questions, take a message | Field, Textarea, Alert | `POST /public/contact` |
| 5 | Sign up | `/signup` | Everyone | Create an owner and a kitchen | Field, Input, Button | `POST /auth/signup` |
| 6 | Login | `/login` | Everyone | Log in an owner or the admin | Field, Input, Alert | `POST /auth/login` |
| 7 | Kitchen menu | `/k/:slug` | Everyone with the link | Pick a day, choose dishes, order | Tabs, MenuDish, NumberInput, Money, Drawer | `GET /public/kitchens/:slug/menu`, `POST /public/kitchens/:slug/orders` |
| 8 | Track order | `/track/:code` | Everyone with a code | Follow or cancel an order | OrderSteps, Money, ConfirmDialog | `GET /public/orders/:code`, `POST /public/orders/:code/cancel` |
| 9 | Dashboard | `/app` | Owner | What to do today, then the week's profit | StatNumber, Card, StatusBadge | `GET /reports/dashboard` |
| 10 | Ingredients | `/app/ingredients` | Owner | Keep ingredient prices | Table, Dialog, Money, EmptyState | `GET`, `POST /ingredients`; `PUT`, `DELETE /ingredients/:id` |
| 11 | Dishes | `/app/dishes` | Owner | Compare cost, price, profit and margin | DishPhoto, PriceBar, Badge | `GET /dishes`; `DELETE /dishes/:id` |
| 12 | Dish editor | `/app/dishes/:id` | Owner | Edit a recipe and see its cost live | Field, PhotoPicker, NumberInput, PriceBar, Alert | `POST /dishes`; `GET`, `PUT /dishes/:id`; `GET /dishes/:id/suggested-price`; `GET /ingredients` |
| 13 | Weekly menu | `/app/menu` | Owner | Plan Monday to Sunday and share the link | WeekGrid, NumberInput, Toast | `GET`, `POST /menu`; `PUT`, `DELETE /menu/:id`; `POST /menu/copy-last-week`; `GET /dishes` |
| 14 | Orders | `/app/orders` | Owner | Move orders through the statuses | Table, StatusBadge, Drawer, ConfirmDialog | `GET /orders`; `GET /orders/:id`; `PATCH /orders/:id/status`; `PATCH /orders/:id/payment` |
| 15 | Profit report | `/app/reports` | Owner | See profit by dish for a week | StatNumber, PriceBar, Table, Recharts chart | `GET /reports/weekly`; `GET /reports/weekly.csv` |
| 16 | Settings and plan | `/app/settings` | Owner | Edit the kitchen, try the demo upgrade | Field, ThemePicker, Card | `GET`, `PUT /kitchen`; `POST /kitchen/demo-upgrade` |
| 17 | Admin overview | `/admin` | Admin | Totals and contact messages | StatNumber, Table | `GET /admin/overview`; `GET /admin/messages` |
| 18 | Admin kitchens | `/admin/kitchens` | Admin | Find a kitchen, switch it on or off | Input, Table, Switch, ConfirmDialog | `GET /admin/kitchens`; `PATCH /admin/kitchens/:id/active` |

- A new dish uses the dish editor at `/app/dishes/new`, so it is not a 19th page.
- The app and admin layouts also use `GET /auth/me` and `POST /auth/logout` on every page.
- A "not found" page and the developer-only `/dev/components` gallery exist, but are not counted.

## 4. User journeys

### Who can do what (use case diagram)

```mermaid
flowchart LR
  visitor([Visitor])
  customer([Customer with a link])
  owner([Kitchen owner])
  admin([Admin])

  subgraph website[Home Kitchen Manager]
    read(Read about the product)
    calculator(Try the price calculator)
    contact(Send a message)
    signup(Sign up)
    order(Order from a kitchen menu)
    track(Follow or cancel an order)
    login(Log in)
    costs(Keep ingredients and recipes, see cost and profit)
    price(Get a suggested price)
    menu(Plan the weekly menu and share its link)
    answer(Answer and cook orders, mark them paid)
    report(Read the profit report)
    csv(Download the report, Pro plan only)
    settings(Change the kitchen and try the plans)
    totals(See totals and messages)
    switch(Switch a kitchen on or off)
  end

  visitor --- read & calculator & contact & signup
  customer --- order & track
  owner --- login & costs & price & menu & answer & report & settings
  report -.-> csv
  admin --- login & totals & switch
```

The owner and the admin must log in before anything else in their list. A customer never has an account.

**J1. Owner's first setup**

1. Opens `/` and presses "Start free".
2. Signs up with a name, kitchen name, email and password, and lands on an empty dashboard.
3. The empty dashboard points to Ingredients. She adds chicken at Rs 650 per kg, and the rest.
4. She adds a dish with its recipe. The price bar shows cost, profit and margin while she types.
5. She asks for a suggested price at a 40% margin, and saves.
6. In Settings she adds a phone, area, delivery fee, closing time and menu color.

**J2. Owner's weekly routine**

1. Opens Weekly menu and presses "Copy last week". Skipped dishes are listed.
2. Changes portion limits, then copies the share link into WhatsApp.
3. Accepts or rejects New orders on the Orders page.
4. Reads the portions to cook for the day, then moves orders to Cooking, Ready and Delivered, and marks them paid.
5. On Sunday, opens the Profit report and sees which dish made money.

**J3. Customer order and tracking**

1. Opens the kitchen link. Picks a day that is still open.
2. Adds portions. The total and delivery fee are always visible.
3. Enters a name, phone and address, and orders.
4. Arrives at `/track/:code`, which refreshes by itself.
5. Can cancel while the order is New.

**J4. Admin switches off a kitchen**

1. Logs in and lands on `/admin`. Reads the totals and messages.
2. Opens Kitchens and searches by name.
3. Turns the switch off and confirms.
4. The kitchen's public menu says it is not available, and new orders are refused. The owner can still log in.

## 5. Features, pages, APIs, tables and tests

T1 to T12 are the PRD's test cases. X1 to X12 are extra tests for "Done when" lines that no PRD case covers; they are listed in [ROADMAP.md](ROADMAP.md). The results are in [TEST_REPORT.md](TEST_REPORT.md).

| Feature | Pages | APIs | Tables | Tests |
| --- | --- | --- | --- | --- |
| F1 Accounts | 5, 6 | `/auth/signup`, `/auth/login`, `/auth/logout`, `/auth/me` | users, kitchens | T12, X1 |
| F2 Ingredients | 10 | `/ingredients`, `/ingredients/:id` | ingredients, recipe_items | T1, X2, X3 |
| F3 Dishes and recipes | 11, 12 | `/dishes`, `/dishes/:id` | dishes, recipe_items, ingredients | T1, X4 |
| F4 Suggested price | 12 | `/dishes/:id/suggested-price` | dishes, recipe_items, ingredients | T2 |
| F5 Weekly menu | 13 | `/menu`, `/menu/:id`, `/menu/copy-last-week` | menu_items, dishes | T9, X5 |
| F6 Public menu and ordering | 7 | `/public/kitchens/:slug/menu`, `/public/kitchens/:slug/orders` | kitchens, menu_items, dishes, orders, order_items | T3, T4, T5, X6, X7 |
| F7 Order tracking | 8 | `/public/orders/:code`, `/public/orders/:code/cancel` | orders, order_items | T9, X8 |
| F8 Order management | 9, 14 | `/orders`, `/orders/:id`, `/orders/:id/status`, `/orders/:id/payment`, `/reports/dashboard` | orders, order_items | T7, T8, T9, X9 |
| F9 Profit report | 9, 15 | `/reports/weekly`, `/reports/weekly.csv`, `/reports/dashboard` | orders, order_items, menu_items | T6, T10, X10 |
| F10 Plans and admin | 3, 4, 16, 17, 18 | `/kitchen`, `/kitchen/demo-upgrade`, `/admin/overview`, `/admin/messages`, `/admin/kitchens`, `/admin/kitchens/:id/active`, `/public/contact` | kitchens, orders, contact_messages | T11, X11, X12 |

Pages 1 (Landing) and 2 (How it works) explain the product. They belong to no single feature. Page 1 reads the dishes that are on sale with `GET /public/dishes` (`services/catalog.js`). Its cards open the kitchen's own menu at `/k/:slug?add=<menu dish>`, because every kitchen takes its own orders. Page 2 calls no API.

### Business rules

| Rule | In short | Enforced in | Tests |
| --- | --- | --- | --- |
| R1 Portions left | Limit minus portions in live orders | Order service, inside the transaction | T3, T4, T9 |
| R2 Closing time | Closes the evening before | Order service; public menu shows it | T5 |
| R3 One day per order | Every item must be for the order's date | Order service | X7 |
| R4 Saved price and cost | Copied into `order_items` | Order service | T6 |
| R5 Delivery fee | In the total, not in the profit | Order and report services | X10 |
| R6 Week | Monday to Sunday by delivery date | One date helper used by menu and reports | T10, X10 |
| R7 Deleting | In use means hidden | Ingredient and dish services | X3 |
| R8 Losses | Warn, but allow | `shared/costing.js` returns `is_loss` | X4 |

## 6. Permissions

"Yes" means the request is allowed. A number is the error status. An owner only ever reaches her own kitchen's records; another kitchen's record gives 404.

| No. | API | Visitor | Owner | Admin |
| --- | --- | --- | --- | --- |
| 1 | `POST /auth/signup` | Yes | Yes | Yes |
| 2 | `POST /auth/login` | Yes | Yes | Yes |
| 3 | `POST /auth/logout` | 401 | Yes | Yes |
| 4 | `GET /auth/me` | 401 | Yes | Yes |
| 5 | `GET /public/kitchens/:slug/menu` | Yes | Yes | Yes |
| 6 | `POST /public/kitchens/:slug/orders` | Yes | Yes | Yes |
| 7 | `GET /public/orders/:code` | Yes | Yes | Yes |
| 8 | `POST /public/orders/:code/cancel` | Yes | Yes | Yes |
| 9 | `POST /public/contact` | Yes | Yes | Yes |
| 10 | `GET /ingredients` | 401 | Yes | 403 |
| 11 | `POST /ingredients` | 401 | Yes | 403 |
| 12 | `PUT /ingredients/:id` | 401 | Yes | 403 |
| 13 | `DELETE /ingredients/:id` | 401 | Yes | 403 |
| 14 | `GET /dishes` | 401 | Yes | 403 |
| 15 | `POST /dishes` | 401 | Yes | 403 |
| 16 | `GET /dishes/:id` | 401 | Yes | 403 |
| 17 | `PUT /dishes/:id` | 401 | Yes | 403 |
| 18 | `DELETE /dishes/:id` | 401 | Yes | 403 |
| 19 | `GET /dishes/:id/suggested-price` | 401 | Yes | 403 |
| 20 | `GET /menu` | 401 | Yes | 403 |
| 21 | `POST /menu` | 401 | Yes | 403 |
| 22 | `PUT /menu/:id` | 401 | Yes | 403 |
| 23 | `DELETE /menu/:id` | 401 | Yes | 403 |
| 24 | `POST /menu/copy-last-week` | 401 | Yes | 403 |
| 25 | `GET /orders` | 401 | Yes | 403 |
| 26 | `GET /orders/:id` | 401 | Yes | 403 |
| 27 | `PATCH /orders/:id/status` | 401 | Yes | 403 |
| 28 | `PATCH /orders/:id/payment` | 401 | Yes | 403 |
| 29 | `GET /reports/dashboard` | 401 | Yes | 403 |
| 30 | `GET /reports/weekly` | 401 | Yes | 403 |
| 31 | `GET /reports/weekly.csv` | 401 | Pro only, else 403 | 403 |
| 32 | `GET /kitchen` | 401 | Yes | 403 |
| 33 | `PUT /kitchen` | 401 | Yes | 403 |
| 34 | `POST /kitchen/demo-upgrade` | 401 | Yes | 403 |
| 35 | `GET /admin/overview` | 401 | 403 | Yes |
| 36 | `GET /admin/messages` | 401 | 403 | Yes |
| 37 | `GET /admin/kitchens` | 401 | 403 | Yes |
| 38 | `PATCH /admin/kitchens/:id/active` | 401 | 403 | Yes |

## 7. Reusable components

Built in Stage 2. Page numbers are from section 3.

| Group | Component | Used on pages |
| --- | --- | --- |
| Actions | Button, Link | All |
| Actions | IconButton | 7, 10 to 14 |
| Forms | Field, Input | 4, 5, 6, 7, 10, 12, 16, 18 |
| Forms | NumberInput | 1, 7, 10, 12, 13, 16 |
| Forms | Select | 10, 12, 13, 14 |
| Forms | Textarea | 4, 7, 12 |
| Forms | Checkbox | 14 (paid) |
| Forms | Switch | 18 |
| Display | Card | 1, 3, 9, 16, 17 |
| Display | Table | 3, 10, 11, 14, 15, 17, 18 |
| Display | Badge | 11, 16, 18 |
| Display | StatusBadge | 8, 9, 14 |
| Display | StatNumber | 9, 15, 17 |
| Display | Money | Every page that shows rupees |
| Display | PriceBar | 1, 2, 11, 12 (four parts); 15 (two parts, D25) |
| Feedback | Toast, Alert, EmptyState, ErrorState, Skeleton | Every page that loads or saves data |
| Overlays | Dialog | 10, 13 |
| Overlays | ConfirmDialog | 8, 10, 11, 12, 14, 18 |
| Overlays | Drawer | 7, 14 |
| Navigation | PublicHeader, PublicFooter | 1 to 8 |
| Navigation | Sidebar, BottomBar | 9 to 18 |
| Navigation | Tabs | 7, 14 |
| Special | WeekGrid | 1, 13 |
| Special | OrderSteps | 2, 8, 14 |
| Special | ThemePicker | 16 |
| Special | CategoryPicture | 1, 7, 11, 12, 13 |

## 8. Database

Nine tables. Money columns end in `_paisa` (D15). `STRICT` makes SQLite check types.

```mermaid
erDiagram
  users ||--o| kitchens : owns
  kitchens ||--o{ ingredients : has
  kitchens ||--o{ dishes : has
  kitchens ||--o{ menu_items : has
  kitchens ||--o{ orders : receives
  dishes ||--|{ recipe_items : "is made of"
  ingredients ||--o{ recipe_items : "is used in"
  dishes ||--o{ menu_items : "appears as"
  orders ||--|{ order_items : contains
  menu_items ||--o{ order_items : "is ordered as"
  users {
    int id PK
    text name
    text email UK
    text password_hash
    text role
  }
  kitchens {
    int id PK
    int owner_id FK
    text name
    text slug UK
    text phone
    text area
    int delivery_fee_paisa
    text closing_time
    text menu_theme
    int is_demo
    text plan
    int is_active
  }
  ingredients {
    int id PK
    int kitchen_id FK
    text name
    text unit
    int unit_price_paisa
    int is_hidden
  }
  dishes {
    int id PK
    int kitchen_id FK
    text name
    text category
    text description
    int price_paisa
    int portions_per_batch
    int packaging_cost_paisa
    int other_cost_paisa
    int is_hidden
    text photo
  }
  recipe_items {
    int id PK
    int dish_id FK
    int ingredient_id FK
    real quantity
  }
  menu_items {
    int id PK
    int kitchen_id FK
    int dish_id FK
    text menu_date
    int portion_limit
  }
  orders {
    int id PK
    int kitchen_id FK
    text tracking_code UK
    text customer_name
    text phone
    text address
    text delivery_date
    text status
    text payment_status
    int delivery_fee_paisa
    int total_paisa
    text created_at
  }
  order_items {
    int id PK
    int order_id FK
    int menu_item_id FK
    text dish_name
    int quantity
    int saved_price_paisa
    int saved_cost_paisa
  }
  contact_messages {
    int id PK
    text name
    text email
    text message
    text created_at
  }
```

`contact_messages` stands alone, as the PRD says.

### Full design

`backend/src/db/schema.sql` creates these tables. Every column is required (`NOT NULL`). Phone and area may be empty text until the owner fills them in.

```sql
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('owner', 'admin'))
) STRICT;

CREATE TABLE kitchens (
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
  is_demo            INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),   -- fictional kitchen, said next to its dishes
  plan               TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  is_active          INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
) STRICT;

CREATE TABLE ingredients (
  id               INTEGER PRIMARY KEY,
  kitchen_id       INTEGER NOT NULL REFERENCES kitchens(id),
  name             TEXT NOT NULL COLLATE NOCASE,
  unit             TEXT NOT NULL CHECK (unit IN ('kg', 'gram', 'litre', 'ml', 'piece', 'dozen', 'pack')),
  unit_price_paisa INTEGER NOT NULL CHECK (unit_price_paisa >= 0),
  is_hidden        INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))
) STRICT;
CREATE UNIQUE INDEX ingredients_visible_name ON ingredients (kitchen_id, name) WHERE is_hidden = 0;

CREATE TABLE dishes (
  id                   INTEGER PRIMARY KEY,
  kitchen_id           INTEGER NOT NULL REFERENCES kitchens(id),
  name                 TEXT NOT NULL COLLATE NOCASE,
  category             TEXT NOT NULL CHECK (category IN ('rice', 'curry', 'barbecue', 'bread', 'sweets', 'drinks')),
  description          TEXT NOT NULL DEFAULT '',
  price_paisa          INTEGER NOT NULL CHECK (price_paisa > 0),
  portions_per_batch   INTEGER NOT NULL CHECK (portions_per_batch > 0),
  packaging_cost_paisa INTEGER NOT NULL DEFAULT 0 CHECK (packaging_cost_paisa >= 0),
  other_cost_paisa     INTEGER NOT NULL DEFAULT 0 CHECK (other_cost_paisa >= 0),
  photo                TEXT NOT NULL DEFAULT '',   -- a name from shared/photos.js
  is_hidden            INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))
) STRICT;
CREATE UNIQUE INDEX dishes_visible_name ON dishes (kitchen_id, name) WHERE is_hidden = 0;

CREATE TABLE recipe_items (
  id            INTEGER PRIMARY KEY,
  dish_id       INTEGER NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  quantity      REAL NOT NULL CHECK (quantity > 0),
  UNIQUE (dish_id, ingredient_id)
) STRICT;
CREATE INDEX recipe_items_ingredient ON recipe_items (ingredient_id);

CREATE TABLE menu_items (
  id            INTEGER PRIMARY KEY,
  kitchen_id    INTEGER NOT NULL REFERENCES kitchens(id),
  dish_id       INTEGER NOT NULL REFERENCES dishes(id),
  menu_date     TEXT NOT NULL CHECK (menu_date IS date(menu_date)),
  portion_limit INTEGER NOT NULL CHECK (portion_limit >= 0),
  UNIQUE (dish_id, menu_date)
) STRICT;
CREATE INDEX menu_items_kitchen_date ON menu_items (kitchen_id, menu_date);

CREATE TABLE orders (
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
CREATE INDEX orders_kitchen_delivery ON orders (kitchen_id, delivery_date);
CREATE INDEX orders_kitchen_created ON orders (kitchen_id, created_at);

CREATE TABLE order_items (
  id                INTEGER PRIMARY KEY,
  order_id          INTEGER NOT NULL REFERENCES orders(id),
  menu_item_id      INTEGER NOT NULL REFERENCES menu_items(id),
  dish_name         TEXT NOT NULL,
  quantity          INTEGER NOT NULL CHECK (quantity > 0),
  saved_price_paisa INTEGER NOT NULL CHECK (saved_price_paisa > 0),
  saved_cost_paisa  INTEGER NOT NULL CHECK (saved_cost_paisa >= 0),
  UNIQUE (order_id, menu_item_id)
) STRICT;
CREATE INDEX order_items_menu_item ON order_items (menu_item_id);

CREATE TABLE contact_messages (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
```

### How portions left is found

```sql
SELECT m.portion_limit - COALESCE(SUM(CASE WHEN o.status NOT IN ('rejected', 'cancelled') THEN oi.quantity END), 0) AS portions_left
FROM menu_items m
LEFT JOIN order_items oi ON oi.menu_item_id = m.id
LEFT JOIN orders o ON o.id = oi.order_id
WHERE m.id = ?
GROUP BY m.id;
```

## 9. Order statuses

```mermaid
stateDiagram-v2
  [*] --> new
  new --> accepted: owner
  new --> rejected: owner
  new --> cancelled: customer
  accepted --> cooking: owner
  accepted --> cancelled: owner
  cooking --> ready: owner
  ready --> delivered: owner
  delivered --> [*]
  rejected --> [*]
  cancelled --> [*]
```

Only `delivered` counts as profit. `rejected` and `cancelled` give their portions back.

## 10. What happens when a customer orders

```mermaid
sequenceDiagram
  actor C as Customer
  participant R as Route
  participant S as Order service
  participant D as SQLite
  C->>R: Day, dishes, quantities, name, phone, address
  R->>R: Check the form with Zod
  R->>S: Clean data
  S->>D: BEGIN IMMEDIATE
  S->>D: Is the kitchen on? Is the plan limit free?
  S->>D: Is the day open? Are portions left?
  alt Every check passes
    S->>D: Save the order with today's price and cost
    S->>D: COMMIT
    S-->>C: 201 with a tracking code
  else Any check fails
    S->>D: ROLLBACK
    S-->>C: 409 with a clear reason
  end
```

## 11. Risks in this plan

| Risk | Plan |
| --- | --- |
| `node:sqlite` is still marked experimental on Node 24.14.1 | One file uses it, so it can be swapped (D2) |
| Vite's development address differs from Express's, which could trip the `Origin` check | The check compares the `Origin` header with the address that the request was sent to, so it works on every address without a setting (D63) |
| Clocks: the laptop may not be set to Pakistan time | One date helper always converts to `Asia/Karachi`. Tests pass in a fixed "now" |
| The public menu could leak costs | Public APIs never return a cost or profit field. A test checks this |
