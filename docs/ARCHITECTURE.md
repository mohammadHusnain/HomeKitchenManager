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
| Frontend | react 19.3.1, react-router 8.5.5, vite 8.4.6, tailwindcss 4.3.5, lucide-react 1.96.0, @tanstack/react-query 5.109.0, recharts 3.11.3, leaflet 1.9.4 (the map, D157) |
| Shared | zod 4.6.7 |
| Backend | express 5.3.0, bcryptjs 3.0.3, jsonwebtoken 9.0.3, cookie-parser 1.4.7, helmet 9.0.0, express-rate-limit 8.7.6, compression 1.8.2 (added in Stage 6, D91), ws 8.23.4 and nodemailer 11.4.1 (customer portal, D133) |
| Development | vitest 5.1.2, supertest 7.3.2, @playwright/test 1.66.1, @axe-core/playwright 4.14.1, eslint 10.17.0, concurrently 10.1.0, sharp 0.35.6 |

## 2. How the parts fit

```mermaid
flowchart LR
  B[Browser: React pages] -->|/api requests| R[Route]
  B <-->|/api/live, a WebSocket| L[Live connection]
  L --> S
  S -->|after saving| L
  R --> S[Service: business rules]
  S --> C[shared/costing.js]
  S --> D[Database files]
  D --> F[(One SQLite file)]
```

A route receives a request, a service applies the business rules, and the database files store the result. The live connection uses the same login and the same services. After something was saved, it tells the open pages of the people it concerns (section 11).

```text
HomeKitchenManager-FYP/
  frontend/src/   pages, layouts, components, lib, styles, fonts, photos, film
  frontend/scripts/  prerender.js writes the public pages as ready HTML
  backend/src/    routes, middleware, services, live, db, lib
  shared/         costing.js, dates.js, order-status.js, photos.js, plans.js, schemas.js
  tests/          unit, api and e2e (browser) tests
  data/           SQLite file, uploaded photos, secrets and saved emails, created on first run, ignored by Git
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
| 6 | Login | `/login` | Everyone | Log in a customer, an owner or the admin | Field, Input, Alert, GoogleButton | `POST /auth/login`; `GET /auth/options`, `GET /auth/google` |
| 7 | Kitchen menu | `/k/:slug` | Everyone with the link | Pick a day, choose dishes, order | Tabs, MenuDish, NumberInput, Money, Drawer | `GET /public/kitchens/:slug/menu`, `POST /public/kitchens/:slug/orders` |
| 8 | Track order | `/track/:code` | Everyone with a code | Follow or cancel an order | OrderSteps, Money, ConfirmDialog | `GET /public/orders/:code`, `POST /public/orders/:code/cancel` |
| 9 | Dashboard | `/app` | Owner | What to do today, then the week's profit | StatNumber, Card, StatusBadge | `GET /reports/dashboard` |
| 10 | Ingredients | `/app/ingredients` | Owner | Keep ingredient prices | Table, Dialog, Money, EmptyState | `GET`, `POST /ingredients`; `PUT`, `DELETE /ingredients/:id` |
| 11 | Dishes | `/app/dishes` | Owner | Compare cost, price, profit and margin | DishPhoto, PriceBar, Badge | `GET /dishes`; `DELETE /dishes/:id` |
| 12 | Dish editor | `/app/dishes/:id` | Owner | Edit a recipe and see its cost live | Field, PhotoPicker, NumberInput, PriceBar, Alert | `POST /dishes`; `GET`, `PUT /dishes/:id`; `GET /dishes/:id/suggested-price`; `GET /ingredients`; `POST /dishes/photo` |
| 13 | Weekly menu | `/app/menu` | Owner | Plan Monday to Sunday and share the link | WeekGrid, NumberInput, Toast | `GET`, `POST /menu`; `PUT`, `DELETE /menu/:id`; `POST /menu/copy-last-week`; `GET /dishes` |
| 14 | Orders | `/app/orders` | Owner | Move orders through the statuses | Table, StatusBadge, Drawer, ConfirmDialog | `GET /orders`; `GET /orders/:id`; `PATCH /orders/:id/status`; `PATCH /orders/:id/payment` |
| 15 | Profit report | `/app/reports` | Owner | See profit by dish for a week | StatNumber, PriceBar, Table, Recharts chart | `GET /reports/weekly`; `GET /reports/weekly.csv` |
| 16 | Settings and plan | `/app/settings` | Owner | Edit the kitchen, try the demo upgrade | Field, ThemePicker, Card | `GET`, `PUT /kitchen`; `POST /kitchen/demo-upgrade` |
| 17 | Admin overview | `/admin` | Admin | Totals and contact messages | StatNumber, Table | `GET /admin/overview`; `GET /admin/messages` |
| 18 | Admin kitchens | `/admin/kitchens` | Admin | Find a kitchen, switch it on or off | Input, Table, Switch, ConfirmDialog | `GET /admin/kitchens`; `PATCH /admin/kitchens/:id/active` |

The customer portal (D117) has five pages in its menu. Cart, checkout and one order belong to page 21.

| No. | Page | Address | Who | Purpose | Main components | APIs |
| --- | --- | --- | --- | --- | --- | --- |
| 19 | Home | `/portal` | Customer | Current orders, dishes for the next days, last orders | OrderCards, DishGrid | `GET /customer/home` |
| 20 | Menu | `/portal/menu`, `/portal/menu/kitchens`, `/portal/menu/kitchens/:slug` | Customer | Search all dishes, see every kitchen and the menu of one, ask its cook, add to the cart | DishGrid, SearchInput, Select | `GET /customer/dishes`; `GET /customer/kitchens`; `POST /customer/cart`; `POST /conversations` |
| 21 | Orders | `/portal/orders`, `/portal/orders/cart`, `/portal/orders/checkout`, `/portal/orders/:reference` | Customer | Cart, checkout, history, live tracking | OrderCards, OrderSteps, TotalRows, ConfirmDialog | `/customer/cart`, `/customer/orders` and what is below them |
| 22 | Messages | `/portal/messages`; owner `/app/messages`; admin `/admin/support` | Customer, owner, admin | Write with a kitchen, before or after an order, or with support. One page for all three | Conversation, Avatar | `/conversations` and what is below it, `/live` |
| 23 | Profile | `/portal/profile` | Customer | Name, phone, addresses, password, log out | Field, Dialog, Avatar | `/customer/profile`, `/customer/addresses`, `/customer/password` |

Around it are the small pages for accounts: `/join`, `/verify-email`, `/forgot-password` and `/reset-password`. The bell is in the bar of every page after a login, for all three roles. Its list is loaded from `/notifications` when it is opened.

**One question for each need.** Every page after a login asks two small things for its frame: `GET /auth/me` and `GET /notifications/counts`. The page itself then asks for its own data, once. `tests/e2e/requests.spec.js` counts the requests of all these pages and fails when there is one more.

- A new dish uses the dish editor at `/app/dishes/new`, so it is not a 19th page.
- The layouts after a login also use `GET /auth/me`, `GET /notifications/counts` and `POST /auth/logout`.
- A "not found" page and the developer-only `/dev/components` gallery exist, but are not counted.

## 4. User journeys

### Who can do what (use case diagram)

```mermaid
flowchart LR
  visitor([Visitor])
  customer([Customer with a link])
  account([Customer with an account])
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
    portal(Use one cart for all kitchens, see old orders, keep addresses)
    write(Write with the kitchen of an order)
    support(Write with the support team)
  end

  visitor --- read & calculator & contact & signup
  customer --- order & track
  account --- login & order & track & portal & write & support
  owner --- login & costs & price & menu & answer & report & settings & write
  report -.-> csv
  admin --- login & totals & switch & support
```

The owner and the admin must log in before anything else in their list. A customer needs no account to order. With one, they can use the customer portal.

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

**J5. Customer with an account**

1. Presses "Make a customer account", fills in the form and opens the link in the email. Or presses "Continue with Google".
2. Searches the menu, adds dishes of two kitchens and opens the cart.
3. Checks the address and the total, and orders. Two orders are made, one for each kitchen.
4. Opens one order. It changes by itself when the cook accepts it.
5. Writes "Could you make it less spicy?". The cook sees it at once and answers.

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
| F11 Customer accounts | 6, 23 | `/auth/register`, `/auth/verify-email`, `/auth/reset-password`, `/auth/google`, `/customer/profile`, `/customer/addresses` | users, sessions, email_tokens, customer_addresses | `api/customer-accounts`, `e2e/portal` |
| F12 Portal orders | 19, 20, 21 | `/customer/home`, `/customer/dishes`, `/customer/cart`, `/customer/orders` | cart_items, orders, order_items, order_status_history | `api/customer-orders`, `e2e/portal` |
| F13 Messages and notifications | 22 | `/conversations`, `/notifications`, `/live` | conversations, chat_messages, notifications | `api/live`, `e2e/portal` |
| F14 Kitchens and own photos | 12, 20, 22 | `/customer/kitchens`, `/dishes/photo`, `/conversations` | kitchens, dishes, conversations; files in `data/uploads` | `api/marketplace`, `e2e/portal` |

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

| No. | API | Visitor | Customer | Owner | Admin |
| --- | --- | --- | --- | --- | --- |
| 1 | `POST /auth/signup` | Yes | Yes | Yes | Yes |
| 2 | `POST /auth/login` | Yes | Yes | Yes | Yes |
| 3 | `POST /auth/logout` | 401 | Yes | Yes | Yes |
| 4 | `GET /auth/me` | 401 | Yes | Yes | Yes |
| 5 | `GET /public/kitchens/:slug/menu` | Yes | Yes | Yes | Yes |
| 6 | `POST /public/kitchens/:slug/orders` | Yes | Yes | Yes | Yes |
| 7 | `GET /public/orders/:code` | Yes | Yes | Yes | Yes |
| 8 | `POST /public/orders/:code/cancel` | Yes | Yes | Yes | Yes |
| 9 | `POST /public/contact` | Yes | Yes | Yes | Yes |
| 10 | `GET /ingredients` | 401 | 403 | Yes | 403 |
| 11 | `POST /ingredients` | 401 | 403 | Yes | 403 |
| 12 | `PUT /ingredients/:id` | 401 | 403 | Yes | 403 |
| 13 | `DELETE /ingredients/:id` | 401 | 403 | Yes | 403 |
| 14 | `GET /dishes` | 401 | 403 | Yes | 403 |
| 15 | `POST /dishes` | 401 | 403 | Yes | 403 |
| 16 | `GET /dishes/:id` | 401 | 403 | Yes | 403 |
| 17 | `PUT /dishes/:id` | 401 | 403 | Yes | 403 |
| 18 | `DELETE /dishes/:id` | 401 | 403 | Yes | 403 |
| 19 | `GET /dishes/:id/suggested-price` | 401 | 403 | Yes | 403 |
| 20 | `GET /menu` | 401 | 403 | Yes | 403 |
| 21 | `POST /menu` | 401 | 403 | Yes | 403 |
| 22 | `PUT /menu/:id` | 401 | 403 | Yes | 403 |
| 23 | `DELETE /menu/:id` | 401 | 403 | Yes | 403 |
| 24 | `POST /menu/copy-last-week` | 401 | 403 | Yes | 403 |
| 25 | `GET /orders` | 401 | 403 | Yes | 403 |
| 26 | `GET /orders/:id` | 401 | 403 | Yes | 403 |
| 27 | `PATCH /orders/:id/status` | 401 | 403 | Yes | 403 |
| 28 | `PATCH /orders/:id/payment` | 401 | 403 | Yes | 403 |
| 29 | `GET /reports/dashboard` | 401 | 403 | Yes | 403 |
| 30 | `GET /reports/weekly` | 401 | 403 | Yes | 403 |
| 31 | `GET /reports/weekly.csv` | 401 | 403 | Pro only, else 403 | 403 |
| 32 | `GET /kitchen` | 401 | 403 | Yes | 403 |
| 33 | `PUT /kitchen` | 401 | 403 | Yes | 403 |
| 34 | `POST /kitchen/demo-upgrade` | 401 | 403 | Yes | 403 |
| 35 | `GET /admin/overview` | 401 | 403 | 403 | Yes |
| 36 | `GET /admin/messages` | 401 | 403 | 403 | Yes |
| 37 | `GET /admin/kitchens` | 401 | 403 | 403 | Yes |
| 38 | `PATCH /admin/kitchens/:id/active` | 401 | 403 | 403 | Yes |
| 39 | `GET /public/dishes` | Yes | Yes | Yes | Yes |
| 40 | `POST /auth/register` | Yes | Yes | Yes | Yes |
| 41 | `POST /auth/resend-verification` | Yes | Yes | Yes | Yes |
| 42 | `POST /auth/verify-email` | Yes | Yes | Yes | Yes |
| 43 | `POST /auth/forgot-password` | Yes | Yes | Yes | Yes |
| 44 | `POST /auth/reset-password` | Yes | Yes | Yes | Yes |
| 45 | `GET /auth/options` | Yes | Yes | Yes | Yes |
| 46 | `GET /auth/google` | Yes | Yes | Yes | Yes |
| 47 | `GET /auth/google/callback` | Yes | Yes | Yes | Yes |
| 48 | `GET /customer/home` | 401 | Yes | 403 | 403 |
| 49 | `GET /customer/dishes` | 401 | Yes | 403 | 403 |
| 50 | `GET /customer/cart` | 401 | Yes | 403 | 403 |
| 51 | `POST /customer/cart` | 401 | Yes | 403 | 403 |
| 52 | `PUT /customer/cart/:id` | 401 | Yes | 403 | 403 |
| 53 | `DELETE /customer/cart/:id` | 401 | Yes | 403 | 403 |
| 54 | `DELETE /customer/cart` | 401 | Yes | 403 | 403 |
| 55 | `POST /customer/orders` | 401 | Yes | 403 | 403 |
| 56 | `GET /customer/orders` | 401 | Yes | 403 | 403 |
| 57 | `GET /customer/orders/:reference` | 401 | Yes | 403 | 403 |
| 58 | `POST /customer/orders/:reference/cancel` | 401 | Yes | 403 | 403 |
| 59 | `GET /customer/profile` | 401 | Yes | 403 | 403 |
| 60 | `PUT /customer/profile` | 401 | Yes | 403 | 403 |
| 61 | `POST /customer/addresses` | 401 | Yes | 403 | 403 |
| 62 | `PUT /customer/addresses/:id` | 401 | Yes | 403 | 403 |
| 63 | `DELETE /customer/addresses/:id` | 401 | Yes | 403 | 403 |
| 64 | `PUT /customer/password` | 401 | Yes | 403 | 403 |
| 65 | `GET /notifications` | 401 | Yes | Yes | Yes |
| 66 | `POST /notifications/read` | 401 | Yes | Yes | Yes |
| 67 | `GET /conversations` | 401 | Own | Own kitchen | Support only |
| 68 | `POST /conversations` | 401 | Own | Own kitchen | Support only |
| 69 | `GET /conversations/:id/messages` | 401 | Own | Own kitchen | Support only |
| 70 | `POST /conversations/:id/messages` | 401 | Own | Own kitchen | Support only |
| 71 | `POST /conversations/:id/read` | 401 | Own | Own kitchen | Support only |
| 72 | `POST /dishes/photo` | 401 | 403 | Yes | 403 |
| 73 | `GET /customer/kitchens` | 401 | Yes | 403 | 403 |
| 74 | `GET /notifications/counts` | 401 | Yes | Yes | Yes |

- A customer only ever reaches their own cart, orders, addresses and notifications. Something of another customer gives 404.
- A conversation gives 404 to everybody who is not one of its two sides. Another kitchen's owner and the admin are strangers to a conversation about an order.
- The live connection follows the same rules: 401 without a login, 403 from another website. Events go only to the people of that order or conversation.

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
| Special | Avatar | 22, 23 |

## 8. Database

Seventeen tables. Money columns end in `_paisa` (D15). `STRICT` makes SQLite check types.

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
  users ||--o{ sessions : "is logged in with"
  users ||--o{ email_tokens : "gets links from"
  users ||--o{ customer_addresses : saves
  users ||--o{ orders : "places, with an account"
  users ||--o{ cart_items : "has in the cart"
  menu_items ||--o{ cart_items : "is chosen as"
  orders ||--|{ order_status_history : "went through"
  users ||--o{ conversations : "is the customer of"
  kitchens ||--o{ conversations : "answers in"
  orders ||--o| conversations : "is talked about in"
  conversations ||--o{ chat_messages : holds
  users ||--o{ notifications : receives
  menu_items ||--o{ order_items : "is ordered as"
  users {
    int id PK
    text name
    text email UK
    text password_hash "missing with Google only"
    text role
    text email_verified_at
    text google_id UK
    text picture_url
    text phone
    text created_at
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
    int customer_id FK "missing for guests"
    text reference UK
    text tracking_code UK
    text customer_name
    text phone
    text address
    text instructions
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
  sessions {
    int id PK
    int user_id FK
    text token_hash UK
    text created_at
    text expires_at
  }
  email_tokens {
    int id PK
    int user_id FK
    text purpose
    text token_hash UK
    text created_at
    text expires_at
  }
  customer_addresses {
    int id PK
    int user_id FK
    text label
    text address
    int is_default
  }
  cart_items {
    int user_id PK, FK
    int menu_item_id PK, FK
    int quantity
  }
  order_status_history {
    int id PK
    int order_id FK
    text status
    text created_at
  }
  conversations {
    int id PK
    text kind
    int customer_id FK
    int kitchen_id FK
    int order_id FK
    int customer_read_id
    int staff_read_id
    int last_message_id
  }
  chat_messages {
    int id PK
    int conversation_id FK
    int sender_id FK
    text side
    text client_id
    text body
    text created_at
  }
  notifications {
    int id PK
    int user_id FK
    text text
    int order_id FK
    int conversation_id FK
    text created_at
    int is_read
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

`backend/src/db/schema.sql` creates these tables. Nearly every column is required (`NOT NULL`). The few that may be missing say why. Phone and area may be empty text until the owner fills them in.

```sql
CREATE TABLE users (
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
CREATE TABLE sessions (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
) STRICT;
CREATE INDEX sessions_user ON sessions (user_id);

-- Links in emails: "verify" confirms the address, "reset" sets a new password. A used link is deleted.
CREATE TABLE email_tokens (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  UNIQUE (user_id, purpose)
) STRICT;

CREATE TABLE customer_addresses (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,
  address    TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1))
) STRICT;
CREATE INDEX customer_addresses_user ON customer_addresses (user_id);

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
  plan               TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  is_active          INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_demo            INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1))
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
  photo                TEXT NOT NULL DEFAULT '',
  price_paisa          INTEGER NOT NULL CHECK (price_paisa > 0),
  portions_per_batch   INTEGER NOT NULL CHECK (portions_per_batch > 0),
  packaging_cost_paisa INTEGER NOT NULL DEFAULT 0 CHECK (packaging_cost_paisa >= 0),
  other_cost_paisa     INTEGER NOT NULL DEFAULT 0 CHECK (other_cost_paisa >= 0),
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
CREATE INDEX orders_customer ON orders (customer_id, id);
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

-- When an order reached each step.
CREATE TABLE order_status_history (
  id         INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(id),
  status     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (order_id, status)
) STRICT;

-- The cart holds no prices. They are looked up every time.
CREATE TABLE cart_items (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (user_id, menu_item_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX cart_items_menu_item ON cart_items (menu_item_id);

-- Every conversation has two sides: the customer and the staff. The staff is the kitchen's owner for an order, and the admin for support.
CREATE TABLE conversations (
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
CREATE UNIQUE INDEX conversations_support ON conversations (customer_id) WHERE kind = 'support';
CREATE UNIQUE INDEX conversations_with_kitchen ON conversations (customer_id, kitchen_id) WHERE kind = 'kitchen';
CREATE INDEX conversations_customer ON conversations (customer_id, last_message_id);
CREATE INDEX conversations_kitchen ON conversations (kitchen_id, last_message_id);

CREATE TABLE chat_messages (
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
CREATE INDEX chat_messages_conversation ON chat_messages (conversation_id, id);

CREATE TABLE notifications (
  id              INTEGER PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text            TEXT NOT NULL,
  order_id        INTEGER REFERENCES orders(id),
  conversation_id INTEGER REFERENCES conversations(id),
  created_at      TEXT NOT NULL,
  is_read         INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1))
) STRICT;
CREATE INDEX notifications_user ON notifications (user_id, id);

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
  ready --> on_the_way: owner
  ready --> delivered: owner
  on_the_way --> delivered: owner
  delivered --> [*]
  rejected --> [*]
  cancelled --> [*]
```

Only `delivered` counts as profit. `rejected` and `cancelled` give their portions back. Every step is written into `order_status_history` with its time, and the customer gets a notification.

## 10. What happens when a customer orders

```mermaid
sequenceDiagram
  actor C as Customer
  actor O as Kitchen owner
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
    S-->>O: order:new, live
  else Any check fails
    S->>D: ROLLBACK
    S-->>C: 409 with a clear reason
  end
```

A checkout in the portal uses the same function (`createOrder` in `services/ordering.js`), once for each kitchen and day, inside one transaction.

## 11. Logins and live messages

**Logins.** After the right password, the backend makes a random text. The cookie `session` holds it, and the table `sessions` holds its SHA-256 fingerprint. Every request looks up the fingerprint. Logging out deletes the row. A new password deletes all rows of that user and closes their live connections.

**Login with Google** (OpenID Connect with a code and PKCE):

```mermaid
sequenceDiagram
  actor C as Customer
  participant B as Backend
  participant G as Google
  C->>B: Opens /api/auth/google
  B-->>C: Go to Google, with state, nonce and a challenge
  C->>G: Logs in there
  G-->>C: Back to /api/auth/google/callback with a code
  C->>B: The code and the state
  B->>G: Changes the code into a signed note
  B->>B: Checks signature, sender, receiver, time and nonce
  B-->>C: Logged in, goes to the portal
```

**A message:**

```mermaid
sequenceDiagram
  actor C as Customer
  participant B as Backend
  participant D as SQLite
  actor K as Kitchen owner
  C->>B: message:send with its own number
  B->>B: Is the login still valid? Is this one of the two sides?
  B->>D: Save the message and the notification
  D-->>B: Saved
  B-->>C: message:saved
  B-->>K: message:new
  K->>B: message:read, when it is on the screen
  B-->>C: message:read, "Sent" becomes "Read"
```

While the connection is lost, the page sends messages through the normal API and asks for news every 15 seconds. It tries to connect again after 1, 2, 4 and up to 30 seconds. After that it reads everything again, so nothing is missing.

## 12. Risks in this plan

| Risk | Plan |
| --- | --- |
| `node:sqlite` is still marked experimental on Node 24.14.1 | One file uses it, so it can be swapped (D2) |
| Vite's development address differs from Express's, which could trip the `Origin` check | The check compares the `Origin` header with the address that the request was sent to, so it works on every address without a setting (D63) |
| Clocks: the laptop may not be set to Pakistan time | One date helper always converts to `Asia/Karachi`. Tests pass in a fixed "now" |
| Live events work inside one running program only | Enough for one computer. Pages read the truth from the API anyway (D127, D128) |
| Real emails and Google need accounts of the student | Both are settings in `.env`. Without them, emails are files and the Google button is hidden (D121) |
| The public menu could leak costs | Public APIs never return a cost or profit field. A test checks this |
