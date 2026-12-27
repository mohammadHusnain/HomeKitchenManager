# Roadmap

Stage 1 (this plan) is done. Each stage below follows its prompt in [BLUEPRINT.md](BLUEPRINT.md), ends with the shared end-of-stage steps, and then waits for approval.

```mermaid
flowchart LR
  S1[1 Plan] --> S2[2 Design system] --> S3[3 Public website] --> S4[4 All pages] --> S5[5 Backend] --> S6[6 Polish] --> S7[7 Testing]
  S1 -. API contract .-> S4
  S1 -. API contract and database .-> S5
```

## Stage 2: Design system

Needs: Stage 1.

1. Set up npm workspaces for `frontend/` and `backend/`, with `npm install`, `npm run dev`, `build`, `start`, `test` and `lint`.
2. Backend: only `GET /api/health`. Vite sends `/api` to Express.
3. Theme file with every color, size, space, corner and duration. Store the two fonts in the project.
4. Build the components listed in [ARCHITECTURE.md](ARCHITECTURE.md) section 7.
5. `PriceBar`: four parts, a two-part mode for reports (D25), and a loss mode.
6. Draw six category pictures.
7. Three layouts: public, owner app, admin.
8. Gallery at `/dev/components`, left out of the production build.
9. Screenshots at 360, 768 and 1280 px, axe check, `DESIGN.md`.

## Stage 3: Public website

Needs: Stage 2.

1. Write `shared/costing.js` with the PRD formulas. Test it with T1 and T2.
2. Outline, then build, the seven landing page sections.
3. Build How it works, Pricing, and Contact and FAQ. The contact form says "not available yet" until Stage 5.
4. Find two or three licensed photographs. Record them in `IMAGE_CREDITS.md`.
5. Cursor trail, scroll reveals, and the optional tiffin drawing.
6. Titles, descriptions, sharing image, skip link, "not found" page.
7. Screenshots at 360, 768, 1280 and 1920 px, then review.

## Stage 4: Remaining 14 pages

Needs: Stages 2 and 3, and the API contract.

1. `frontend/src/lib/api.js`, with sample data in `frontend/src/fixtures/` copied from the contract's examples.
2. `shared/schemas.js` (form rules) and `shared/order-status.js` (allowed moves).
3. Pages, in this order: Sign up and Login, Ingredients, Dishes, Dish editor, Weekly menu, Kitchen menu, Track order, Orders, Dashboard, Profit report, Settings, Admin overview, Admin kitchens.
4. Route protection, and every loading, empty, error and success state.
5. A production build must refuse to run while sample data is on.
6. Browser tests for journeys J1 to J4. Screenshots of all 18 pages at 360 and 1280 px. axe on each.
7. List every sample-data file for Stage 5 to delete.

## Stage 5: Backend and connection

Needs: Stages 1 and 4.

1. Compare every frontend action with the contract.
2. Create the database from ARCHITECTURE section 8.
3. Login, permissions and the `Origin` check.
4. Seven slices. For each: service, API, tests, connect the page, delete its sample data, check in a browser.

| Slice | Covers | Tests |
| --- | --- | --- |
| 1 | Sign up, login, logout, settings | T12, X1 |
| 2 | Ingredients and dishes | T1, T2, T11, X2, X3, X4 |
| 3 | Weekly menu | X5 |
| 4 | Public menu and ordering | T3, T4, T5, X6, X7, X8 |
| 5 | Order management | T7, T8, T9, X9 |
| 6 | Dashboard and reports | T6, T10, X10 |
| 7 | Plans, admin and contact | X11, X12 |

5. Demo data command: two kitchens, eight dishes, four weeks of orders.
6. Delete `fixtures/`, its setting and label. Add a check that fails if they return.
7. Every API: success, bad input, no login, wrong role. Restart and confirm that data is still there.

## Stage 6: Motion, images and performance

Needs: Stage 5.

1. Measure first: Lighthouse, phone mode, three runs on Landing, Kitchen menu, Dashboard, Orders and Profit report.
2. Fix the largest causes. Check images and motion.
3. Record the product film.
4. Measure again, and report before and after.

| Measure | Target |
| --- | --- |
| Main content visible (LCP) | 2.5 seconds or less |
| Layout movement (CLS) | 0.1 or less |
| Blocked time (TBT) | 200 ms or less |
| Landing page JavaScript, compressed | 150 KB or less |
| Main photograph on a phone | 120 KB or less |
| Lighthouse accessibility | 95 or more |

## Stage 7: Testing and security

Needs: Stage 6 and every earlier report.

1. Install from a clean copy by following only the README.
2. Run T1 to T12, X1 to X12, the four journeys and the edge cases in Prompt 7, Step 3.
3. Compare every API with the contract and the permission table.
4. Audit security:

| Check | Expected |
| --- | --- |
| Open or change kitchen B's records as owner A | 404, nothing changes |
| Send `role`, `plan` or `kitchen_id` in sign up and settings | Ignored |
| Try many passwords | Slowed down, same message |
| Changed, expired or missing login | Refused |
| SQL text in forms, search and addresses | Treated as plain text |
| Script tags in names and messages | Shown as text |
| A change sent from another website | Refused |
| Changed prices and totals in an order | Backend values are used |
| Guessing tracking codes | Not found, then slowed down |
| A dish named `=1+1` in the CSV | Shown as text |
| Responses, errors, logs and built files | No passwords, tokens, paths or secrets |
| Headers, cookie flags and allowed origins | Safe in the production build |
| `npm audit` and unused packages | No unexplained high or critical issue |
| File upload | Not applicable, the product has none |

5. Fix by severity, run everything again, then write `README.md`, `VIVA.md`, `AI_USE.md` and the final checklist.

## Extra tests

These cover "Done when" lines and rules that T1 to T12 do not reach.

| No. | Test | Expected |
| --- | --- | --- |
| X1 | Log in with a wrong password; sign up a new owner | Refused; the new kitchen is empty |
| X2 | Change an ingredient price | Every dish that uses it has a new cost |
| X3 | Delete a used and an unused ingredient or dish | Hidden; deleted. Old orders still show the name |
| X4 | Save a dish priced below its cost | Saved, with cost, profit, margin and a loss warning |
| X5 | Copy last week, then edit | Copied, hidden dishes skipped and listed, limits editable |
| X6 | Send a false price and total in an order | The saved total uses the backend's price |
| X7 | Order dishes from two days together | Refused |
| X8 | Open an unknown tracking code; cancel an accepted order | A clear message; refused |
| X9 | Read portions to cook for a day | Only accepted and cooking orders count |
| X10 | Deliver 40 biryani portions in the week of 28 December 2026 | Rs 16,000 revenue, Rs 10,600 cost, Rs 5,400 profit, no delivery fee, and days in January 2027 are included |
| X11 | Place the 51st order in a month; download the CSV on Free | Refused, and the menu says ordering is closed; refused |
| X12 | Switch a kitchen off | Menu hidden, orders refused, owner can still log in |

## Risks

| Risk | Handled in | How |
| --- | --- | --- |
| Frontend and backend do not match | 4, 5 | Both follow the API contract; Stage 5 starts by comparing them |
| Sample data stays in the final product | 5 | An automatic check fails if any remains |
| The last portion is sold twice | 5 | One transaction, tested with two orders at once (T4) |
| Money drifts by small amounts | 3, 5 | Whole paisa and one costing file |
| The site looks generic or gets slow | 2, 6 | Motion limits, then real measurements |
| Dates are wrong near midnight or New Year | 5, 7 | One date helper; tests use a fixed time |
| A photograph's license cannot be confirmed | 3 | Use a category picture instead |
| `node:sqlite` changes | 5 | Only one file uses it (D2) |
| The student cannot explain the code | All | A learning note and one small change in every stage |
| The live demo fails | 7 | Demo data on the laptop, and a backup recording |
