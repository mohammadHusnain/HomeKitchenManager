# Customer portal

The plan was written on 28 December 2026, before the code. Everything in it is built. What was tested is in [TEST_REPORT.md](TEST_REPORT.md), every API is in [API_CONTRACT.md](API_CONTRACT.md).

A customer makes an account, chooses dishes from all kitchens, orders, follows the order live and writes with the kitchen.

## 1. What was already there

| Part | What exists | What the portal does with it |
| --- | --- | --- |
| Dishes and prices | Owners set them. `menu_items` says which dish is cooked on which day | Reads the same tables. Nothing is copied |
| Orders | Guests order from one kitchen's menu. The backend checks the rules and saves the price | The same function places portal orders, so there is one set of rules |
| Order management | `/app/orders`, used by the kitchen's owner | The owner is the **order handler**. They get new orders and messages live |
| Admin | `/admin`, with kitchens and messages from the contact page | The admin is the **support team** |
| Login | One table `users`, roles `owner` and `admin`, one cookie | A third role, `customer`. Still one login page |
| Payment | Only "pay the kitchen when the food arrives" | The same. There is no payment gateway |
| Live updates | None. Pages asked again every 15 seconds | One WebSocket. Asking again stays as the fallback |

## 2. The five pages

| Page | Address | Holds |
| --- | --- | --- |
| Home | `/portal` | Current orders, dishes for the next days, most ordered, new dishes, categories, last orders |
| Menu | `/portal/menu` | Search, category, day, order of the list, details of a dish, add to cart |
| Orders | `/portal/orders` | Order history. Inside it: `/cart`, `/checkout` and one order with its tracking |
| Messages | `/portal/messages` | Support, and one conversation for each order |
| Profile | `/portal/profile` | Name, phone, addresses, password, log out |

The owner answers at `/app/messages`, the admin at `/admin/support`, a rider at `/rider/messages`. All use the same page as the customer. How the food gets to the customer, with the map and the rider, is in [RIDERS.md](RIDERS.md).

Outside the portal: `/join`, `/verify-email`, `/forgot-password` and `/reset-password`. Notifications open from the bell on every page. The menu also has a view of all kitchens (D139), and a customer can write to a kitchen before ordering (D140).

## 3. Decisions

1. **One cart, several orders.** A cart may hold dishes of several kitchens and days. Each kitchen cooks, delivers and is paid by itself, so checkout makes one order for each kitchen and day. All of them are saved together or none is.
2. **The cart is in the database.** It survives a reload and is the same on the phone and the computer.
3. **The customer's total is only compared.** The backend calculates the total from today's prices. If the customer saw another one, nothing is ordered and the page shows the new total.
4. **Sessions are rows in the database.** The cookie holds a random text, and the database holds only its hash. Logging out deletes the row, so a copied cookie stops working at once. A session lasts 7 days and gets a new cookie every day. Scripts never see a token, so there are no separate access and refresh tokens.
5. **Confirming the email is a setting, and it is off for now (D163).** A new customer registers, comes to the login page and can log in at once. With `EMAIL_CONFIRMATION=true` the first login needs the link from the email. The database never marks an email as confirmed when it was not.
6. **Google login** uses the official OpenID Connect flow on the backend. The button appears only when a client ID is set.
7. **A Google login never takes over a kitchen or admin account** with the same email.
8. **Two sides in every conversation:** the customer and the staff. For an order the staff is the kitchen's owner, for support it is the admin. The admin does not read conversations about orders.
9. **A new step "On the way"** between ready and delivered. An owner may still go from ready straight to delivered.
10. **Sent, then told.** Messages and orders are saved first. Live events leave only after the database has committed.
11. **No invented content.** There are no offers and no ratings, because the product has none. "Most ordered" and "New" come from real rows.

## 4. New tables and columns

| Table | New | Why |
| --- | --- | --- |
| `users` | role `customer`, `email_verified_at`, `google_id`, `picture_url`, `phone`, `created_at`; the password may be missing | Customers, Google accounts |
| `orders` | `customer_id`, `reference`, `instructions`, status `on_the_way` | Order history and tracking |
| `sessions` | new | Logins that can be ended |
| `email_tokens` | new | Links for verification and a new password. Used once |
| `customer_addresses` | new | Saved addresses |
| `cart_items` | new | The cart |
| `order_status_history` | new | When each step happened |
| `conversations`, `chat_messages` | new | Messages. The two "read up to" columns are the read receipts |
| `notifications` | new | The bell |

An older database is changed when the backend starts. Before that, a copy is saved beside it.

## 5. Live events

One WebSocket at `/api/live`. It uses the login cookie and accepts only our own pages.

| Event | Direction | Meaning |
| --- | --- | --- |
| `ready` | to the browser | Connected and logged in |
| `message:send` | to the backend | Send a message. Answered with `message:saved` or `error` |
| `message:new` | to the browser | A message was saved |
| `message:read` | both | Read up to this message |
| `typing:start`, `typing:stop` | both | Someone is typing |
| `order:new` | to the owner | A new order |
| `order:status` | to the browser | A step or the payment changed |
| `notification:new` | to the person it is for | Something for the bell |

Every message carries an id made by the browser. Sending it twice saves it once. After a lost connection the browser connects again and loads what it missed through the normal API.

## 6. What it cannot do

- Real emails and the login with Google need settings of your own. The steps are in the [README](../README.md).
- Live events work inside one running program (D128).
- The admin does not see conversations about orders (D124).
- A guest order has no conversation. The cook calls the customer.
- Files and pictures cannot be sent in messages.
- Nothing is paid online. This has not changed.

### Where the places come from

- The villages of Shahkot: the map [Tehsil Council Shahkot](https://lgcd.punjab.gov.pk/system/files/Tehsil%20Council%20%20Shahkot.pdf) of the Punjab government.
- Shahkot city, the towns nearby, Faisalabad and Lahore: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- The map pictures come from the server of OpenStreetMap, which is free for small websites. A big website needs its own map service.
- 14 villages stand on their place in OpenStreetMap. The others stand in the middle of their land, so these positions are close, not exact. To correct one, change its numbers in `shared/places.js`.

## 7. Order of work

1. Tables, migration and sessions.
2. Accounts: registration, email, Google.
3. Cart, checkout, orders, tracking.
4. WebSocket, messages, notifications.
5. The five pages.
6. Messages for the owner and the admin.
7. Tests, security, speed, documents.
