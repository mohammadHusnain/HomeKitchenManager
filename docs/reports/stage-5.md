# Stage 5 report: backend and connection

Every button and form now works with real, saved data. The sample data of Stage 4 is gone.

## Step 1: every frontend action, compared with the contract

`tests/api/contract.test.js` compares the real answer of all 38 operations with the examples in the contract: the same fields and the same kinds of values.

| Page | Action | API | Tables | Result |
| --- | --- | --- | --- | --- |
| Sign up | Create an account | `POST /auth/signup` | users, kitchens | matches |
| Login | Log in | `POST /auth/login` | users, kitchens | matches |
| All private pages | Who is logged in | `GET /auth/me` | users, kitchens | matches |
| All private pages | Log out | `POST /auth/logout` | none | matches |
| Kitchen menu | See the menu | `GET /public/kitchens/:slug/menu` | kitchens, menu_items, dishes, orders, order_items | matches |
| Kitchen menu | Place an order | `POST /public/kitchens/:slug/orders` | the same, and recipe_items, ingredients | matches |
| Track order | Follow | `GET /public/orders/:code` | orders, order_items, kitchens | matches |
| Track order | Cancel | `POST /public/orders/:code/cancel` | orders | matches |
| Contact | Send a message | `POST /public/contact` | contact_messages | was missing, now matches |
| Ingredients | List, add, change, delete | `GET`, `POST /ingredients`; `PUT`, `DELETE /ingredients/:id` | ingredients, recipe_items | matches |
| Dishes | List, delete | `GET /dishes`; `DELETE /dishes/:id` | dishes, recipe_items, menu_items | matches |
| Dish editor | Open, add, change | `GET`, `PUT /dishes/:id`; `POST /dishes` | dishes, recipe_items, ingredients | matches |
| Dish editor | Suggest a price | `GET /dishes/:id/suggested-price` | dishes, recipe_items, ingredients | matches |
| Weekly menu | See, add, change a limit, remove, copy | `GET`, `POST /menu`; `PUT`, `DELETE /menu/:id`; `POST /menu/copy-last-week` | menu_items, dishes, order_items | matches |
| Orders | List, open, move, mark paid | `GET /orders`; `GET /orders/:id`; `PATCH /orders/:id/status`; `PATCH /orders/:id/payment` | orders, order_items | matches |
| Dashboard | Today and this week | `GET /reports/dashboard` | orders, order_items | matches |
| Profit report | See, download | `GET /reports/weekly`; `GET /reports/weekly.csv` | orders, order_items, menu_items | matches |
| Settings | See, save, switch the plan | `GET`, `PUT /kitchen`; `POST /kitchen/demo-upgrade` | kitchens, dishes, orders | matches |
| Admin overview | Totals, messages | `GET /admin/overview`; `GET /admin/messages` | kitchens, orders, contact_messages | matches |
| Admin kitchens | Search, switch on or off | `GET /admin/kitchens`; `PATCH /admin/kitchens/:id/active` | kitchens, users, orders | matches |

The contract itself had two gaps, now corrected (D84).

## What was built

| Part | Where |
| --- | --- |
| Database: 9 tables, foreign keys, prepared statements only | `backend/src/db/` |
| Business rules | `backend/src/services/` |
| Addresses | `backend/src/routes/` |
| Login, same-website check, limits against guessing, one error handler | `backend/src/middleware/` |
| Demo data: 2 kitchens, 8 dishes, 4 weeks of orders | `npm run demo-data` |

## Test cases

All are automatic. They run with `npm test`, and the page side of T12 runs with `npm run test:e2e`.

| Case | File in `tests/` | Result |
| --- | --- | --- |
| T1, T2, T11, X2, X3, X4 | `api/dishes.test.js` | Pass |
| T3, T4, T5, T9, X6, X7, X8 | `api/ordering.test.js` | Pass |
| T4 with two server programs, and a restart | `api/server.test.js` | Pass |
| T6, T8, T9, T10, X9, X10, X11 (CSV) | `api/orders.test.js` | Pass |
| T7, T12, and login and role for all 38 operations | `api/permissions.test.js` | Pass |
| X1 | `api/accounts.test.js` | Pass |
| X5 | `api/menu.test.js` | Pass |
| X11 (51st order), X12 | `api/plans-admin.test.js` | Pass |

## Problems found and fixed

| Problem | Found by | Fix |
| --- | --- | --- |
| A mistyped week in the address left an empty page | Looking at the pages with real data | Wrong values are ignored, and a safety page exists (D87) |
| After sending the contact form, the keyboard lost its place | Browser test | The answer receives the focus and is read aloud |
| Two owner journeys disturbed each other in the tests | Browser test | The admin journey uses its own kitchen |

## Checks run

| Check | Result |
| --- | --- |
| Lint | No errors |
| `npm test` | 209 pass |
| `npm run test:e2e` on Chromium, 1280 and 360 px | 93 pass, 1 skipped on purpose (cursor trail on a phone) |
| Prices changed by the browser do not change the total | Pass (X6) |
| Data after stopping and starting the server | Still there |
| Sample data check | None left |
| `npm run dev`: pages on 5180, backend on 3000 | Works, and another website's request is refused |
| Screenshots of the owner, admin and customer pages with demo data | Looked at |

Firefox and WebKit follow in Stage 7.
