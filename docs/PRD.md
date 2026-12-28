# Home Kitchen Manager PRD

Dec 28, 2026 · Paolo Pana

## Overview

Home Kitchen Manager is a website where people who sell home-cooked food plan a weekly menu, take orders and see the profit on every dish. Many kitchens can sign up, and each one sees only its own data.

In one breath: “A home cook adds her dishes and ingredient prices. She shares one menu link. Customers order from it. The website tells her what to cook and which dish makes money.”

### Problem

Many home cooks run their business through WhatsApp messages and a notebook. This causes three problems:

- Lost orders: messages get buried, and portions are oversold.
- Guessed prices: a dish can sell well and still earn almost nothing, because nobody added up its real cost.
- Repeated work: the menu is typed and sent again every week.

### Goals

| Goal | How we know it is met |
| --- | --- |
| Plan a week quickly | Last week’s menu can be copied in one click |
| Never oversell a dish | An order above the remaining portions is refused |
| Show true profit per dish | Report totals match hand-calculated test cases exactly |
| Keep kitchens separate | One kitchen can never open another kitchen’s data |

## Users and scope

The website has three kinds of user, and only two of them need an account.

| User | Needs an account | What they do |
| --- | --- | --- |
| Kitchen owner | Yes | Manages ingredients, dishes, menus, orders and reports |
| Customer | No | Opens the kitchen’s menu link, orders and tracks the order |
| Admin | Yes, created automatically | Sees all kitchens and can switch one off |

### Included in version 1

- Ingredient prices, recipes and automatic cost per portion
- Weekly menu with a portion limit for each dish
- Public menu page, ordering and order tracking
- Order statuses, and paid or unpaid tracking
- Weekly profit report with charts and export
- Free and Pro plans with a demo upgrade

### Not included

- Real online payments: customers pay by cash or bank transfer outside the website
- Live rider tracking
- Automatic WhatsApp or SMS messages, which need paid services
- A mobile app: the website works on phones instead
- Dish photo uploads: each food category has a built-in picture

## How it works

The owner sets up her dishes once, then repeats a short weekly routine.

1. The owner adds ingredients with their prices, such as chicken at Rs 650 per kg.
2. She adds a dish with its recipe, and the website calculates the cost per portion.
3. She puts dishes on the weekly menu, each with a portion limit.
4. She shares her menu link on WhatsApp.
5. Customers order from the link and get a tracking code.
6. She accepts, cooks and delivers the orders.
7. At the end of the week, the report shows the profit on each dish.

### Order statuses

Only a delivered order counts as profit.

```mermaid
flowchart LR
  New --> Accepted --> Cooking --> Ready --> Delivered
  New -- owner --> Rejected
  New -- customer --> Cancelled
  Accepted -- owner --> Cancelled
```

A customer can cancel only while the order is New. The owner can reject a New order or cancel an Accepted one. Rejected and cancelled orders give their portions back to the menu.

## Features

Ten features make up version 1. Each is finished only when its “Done when” column is true.

| No. | Feature | What it does | Done when |
| --- | --- | --- | --- |
| F1 | Accounts | Owner signs up, logs in and gets her own kitchen | A wrong password is refused, and a new owner starts with an empty kitchen |
| F2 | Ingredients | Stores each ingredient’s name, unit and price | Changing a price updates the cost of every dish that uses it |
| F3 | Dishes and recipes | Stores the recipe, portions per batch, packaging cost and selling price | Cost, profit and margin show as soon as the recipe is saved |
| F4 | Suggested price | Suggests a selling price for a target margin | The suggestion matches the pricing formula in this document |
| F5 | Weekly menu | Assigns dishes to days with portion limits | Last week’s menu can be copied, then edited |
| F6 | Public menu and ordering | Customers order without an account | A sold-out dish, or a day that has closed, cannot be ordered |
| F7 | Order tracking | Customer checks progress with a tracking code | The page shows the current status, and an unknown code shows a clear message |
| F8 | Order management | Owner moves orders through the statuses and marks them paid | A status cannot be skipped, and each day shows total portions to cook |
| F9 | Profit report | Shows revenue, cost and profit per dish for a week | Only delivered orders are counted |
| F10 | Plans and admin | Free and Pro limits, and admin control of kitchens | Limits are enforced by the backend, and a switched-off kitchen’s menu is hidden |

## Pages

The website has 18 pages: 8 public, 8 for the kitchen owner and 2 for the admin.

| No. | Page | Who sees it | What is on it |
| --- | --- | --- | --- |
| 1 | Landing | Everyone | Headline, benefits, sample menu, sign-up button |
| 2 | How it works | Everyone | The weekly routine in simple steps |
| 3 | Pricing | Everyone | Free and Pro plans compared |
| 4 | Contact and FAQ | Everyone | Common questions and a message form |
| 5 | Sign up | Everyone | Owner name, kitchen name, email, password |
| 6 | Login | Everyone | Email and password, for owners and the admin |
| 7 | Kitchen menu | Everyone with the link | This week’s dishes by day, portions left, cart and order form |
| 8 | Track order | Everyone with a code | Status, items, total, cancel button while New |
| 9 | Dashboard | Owner | Today’s orders, portions to cook, week’s profit, best dish |
| 10 | Ingredients | Owner | List, prices, add and edit |
| 11 | Dishes | Owner | Dish list with cost, price, profit and margin |
| 12 | Dish editor | Owner | Recipe, portions per batch, packaging cost, suggested price |
| 13 | Weekly menu | Owner | Monday to Sunday grid, portion limits, copy last week, share link |
| 14 | Orders | Owner | Orders filtered by day and status, with details, status and payment buttons |
| 15 | Profit report | Owner | Weekly totals, charts by dish, CSV download, print to PDF |
| 16 | Settings and plan | Owner | Kitchen details, delivery fee, closing time, demo upgrade |
| 17 | Admin overview | Admin | Total kitchens, orders and Pro plans, contact messages |
| 18 | Admin kitchens | Admin | Kitchen list with search and an on/off switch |

## Profit formulas

Profit per portion is the selling price minus everything spent to make that portion. The formulas are simple arithmetic in the backend code.

| Value | Formula |
| --- | --- |
| Batch cost | Sum of quantity × unit price for every ingredient |
| Cost per portion | Batch cost ÷ portions per batch + packaging cost + other cost |
| Profit per portion | Selling price − cost per portion |
| Margin | Profit per portion ÷ selling price × 100 |
| Suggested price | Cost per portion ÷ (1 − target margin), rounded up to the next Rs 10 |
| Weekly dish profit | Sum over delivered orders of quantity × (saved price − saved cost) |

“Other cost” is the owner’s own estimate of gas and electricity per portion.

### Worked example: chicken biryani

One batch makes 10 portions. The prices are examples, not current market rates.

| Ingredient | Quantity | Unit price (Rs) | Cost (Rs) |
| --- | --- | --- | --- |
| Chicken | 2 kg | 650 | 1,300 |
| Rice | 1.5 kg | 350 | 525 |
| Cooking oil | 0.3 litre | 550 | 165 |
| Vegetables and yogurt | 1 kg | 200 | 200 |
| Spice mix | 1 pack | 110 | 110 |
| Batch cost |  |  | 2,300 |

- Cost per portion: 2,300 ÷ 10 = Rs 230, plus Rs 20 packaging and Rs 15 other cost = Rs 265.
- Profit per portion: at a price of Rs 400, profit is Rs 135, a margin of 33.75%.
- Weekly profit: 40 delivered portions bring in Rs 16,000, cost Rs 10,600 and earn Rs 5,400.
- Suggested price: for a 40% margin, 265 ÷ 0.60 = 441.67, so the website suggests Rs 450.

## Business rules

The backend checks every rule below, even if the page already checked it.

1. Portions left = portion limit − portions in orders that are not rejected or cancelled.
2. Closing time: orders for a day close at the kitchen’s chosen time on the day before. The default is 9:00 pm, Pakistan time.
3. One delivery day per order: a customer who wants food on two days places two orders.
4. Saved price and cost: each order keeps the dish price and cost from the moment it was placed. Later price changes never alter old reports.
5. Delivery fee: it is added to the customer’s total but left out of dish profit.
6. Week: a week runs from Monday to Sunday, based on the delivery date.
7. Deleting: a dish or ingredient that is already in use is hidden, not deleted, so old records stay correct.
8. Losses: a dish priced below its cost shows a red warning, but the owner can still sell it.

### Plans

| Limit | Free | Pro (demo) |
| --- | --- | --- |
| Price per month | Rs 0 | Rs 999 |
| Active dishes | 10 | Unlimited |
| Orders per calendar month | 50 | Unlimited |
| Profit report | On screen | On screen and CSV download |

The upgrade button switches the plan without taking money, and the page is clearly labelled as a demo. It never asks for card details. When a Free kitchen reaches 50 orders, its menu page says that ordering is closed for the month.

## Technical design

The website is a React frontend that talks to a Node and Express backend, which stores everything in one SQLite file. SQLite needs no installation or account, because the backend creates the file on first run.

| Part | Technology | Its job |
| --- | --- | --- |
| Frontend | React, Vite, Tailwind CSS | The pages people see |
| Backend | Node.js, Express, plain JavaScript | Rules, calculations and APIs |
| Database | SQLite | Stores all records in one file |
| Charts | Recharts | Profit and revenue charts |
| Tests | Vitest, Supertest | Automatic checks of formulas and APIs |

### Database tables

Nine tables hold the data. Every kitchen record carries a kitchen ID, directly or through its parent, which keeps kitchens separate.

| Table | Main fields | Belongs to |
| --- | --- | --- |
| users | id, name, email, password_hash, role | none |
| kitchens | id, owner_id, name, slug, phone, area, delivery_fee, closing_time, plan, is_active | users |
| ingredients | id, kitchen_id, name, unit, unit_price, is_hidden | kitchens |
| dishes | id, kitchen_id, name, category, description, price, portions_per_batch, packaging_cost, other_cost, is_hidden | kitchens |
| recipe_items | id, dish_id, ingredient_id, quantity | dishes, ingredients |
| menu_items | id, kitchen_id, dish_id, menu_date, portion_limit | kitchens, dishes |
| orders | id, kitchen_id, tracking_code, customer_name, phone, address, delivery_date, status, payment_status, delivery_fee, total, created_at | kitchens |
| order_items | id, order_id, menu_item_id, dish_name, quantity, saved_price, saved_cost | orders, menu_items |
| contact_messages | id, name, email, message, created_at | none |

### APIs

All addresses start with /api . Owner and admin APIs need a login.

| Method | Address | Access | Purpose |
| --- | --- | --- | --- |
| POST | /auth/signup | Public | Create an owner and her kitchen |
| POST | /auth/login | Public | Log in |
| POST | /auth/logout | Logged in | Log out |
| GET | /auth/me | Logged in | Get the current user |
| GET | /public/kitchens/:slug/menu | Public | This week’s menu and portions left |
| POST | /public/kitchens/:slug/orders | Public | Place an order |
| GET | /public/orders/:code | Public | Track an order |
| POST | /public/orders/:code/cancel | Public | Cancel a New order |
| POST | /public/contact | Public | Send a message |
| GET, POST | /ingredients | Owner | List or add ingredients |
| PUT, DELETE | /ingredients/:id | Owner | Edit or hide an ingredient |
| GET, POST | /dishes | Owner | List or add dishes with recipes |
| GET, PUT, DELETE | /dishes/:id | Owner | View, edit or hide a dish |
| GET | /dishes/:id/suggested-price | Owner | Price for a target margin |
| GET, POST | /menu | Owner | View a week or add a dish to a day |
| PUT, DELETE | /menu/:id | Owner | Change a limit or remove a dish |
| POST | /menu/copy-last-week | Owner | Copy the previous week |
| GET | /orders | Owner | List orders by day and status |
| GET | /orders/:id | Owner | View one order |
| PATCH | /orders/:id/status | Owner | Move to the next status, reject or cancel |
| PATCH | /orders/:id/payment | Owner | Mark paid or unpaid |
| GET | /reports/dashboard | Owner | Today’s numbers |
| GET | /reports/weekly | Owner | Profit by dish for a week |
| GET | /reports/weekly.csv | Owner, Pro | Download the report |
| GET, PUT | /kitchen | Owner | View or edit settings |
| POST | /kitchen/demo-upgrade | Owner | Switch between Free and Pro |
| GET | /admin/overview | Admin | Totals across all kitchens |
| GET | /admin/messages | Admin | Read contact messages |
| GET | /admin/kitchens | Admin | List and search kitchens |
| PATCH | /admin/kitchens/:id/active | Admin | Switch a kitchen on or off |

## Security and testing

The most important check is that one kitchen can never see another kitchen’s data. The backend takes the kitchen from the logged-in user, never from the page.

### Security and quality

- Passwords are stored as bcrypt hashes, never as plain text.
- The login token sits in an HTTP-only cookie, so page scripts cannot read it.
- Tracking codes are long and random, so nobody can guess another customer’s order.
- The backend validates every form and limits repeated login and order attempts.
- Pages work on a phone 360 pixels wide, with clear labels and readable colors.
- Every list has a loading, empty and error message.

### Test cases

All tests run automatically on fictional demo data, so no outside testers are needed.

| No. | Test | Expected result |
| --- | --- | --- |
| T1 | Calculate the biryani example | Cost Rs 265, profit Rs 135, margin 33.75% |
| T2 | Suggest a price for a 40% margin | Rs 450 |
| T3 | Order 6 portions when 5 are left | Refused, with the remaining number shown |
| T4 | Two customers order the last portion together | One order succeeds and the other is refused |
| T5 | Order after closing time | Refused |
| T6 | Change a dish price after an order | The old order and report stay the same |
| T7 | Kitchen A opens kitchen B’s order | “Not found” error |
| T8 | Move an order from New straight to Delivered | Refused |
| T9 | Cancel an order for 3 portions | 3 portions return to the menu |
| T10 | Weekly report with cancelled orders | Only delivered orders are counted |
| T11 | Add an 11th active dish on the Free plan | Refused, with an upgrade message |
| T12 | Open an owner page without logging in | Sent to the login page |

## Build plan

The website is built in six stages, and each stage works on its own before the next begins.

1. Foundation: project setup, database, sign up, login and page layout.
2. Costing: ingredients, dishes, recipes and profit formulas.
3. Menu and ordering: weekly menu, public menu page, ordering and tracking.
4. Orders and reports: statuses, payments, dashboard and profit report.
5. SaaS parts: plans, admin pages, landing, pricing and contact pages.
6. Finish: demo data, all tests, phone layout, diagrams and viva notes.

### Risks

| Risk | What to do |
| --- | --- |
| The student cannot explain the code | After each stage, she explains it aloud and makes one small change herself |
| Example prices look like real rates | Label them as examples and let the owner edit them |
| The live demo fails | Run it on a laptop with demo data, and keep a screen recording as backup |
| Free hosting deletes the SQLite file | Demo locally, or choose hosting with permanent storage |

### Open questions

Does the supervisor approve this topic and scope?

What are Riphah’s rules on using AI tools, and how must their use be declared?

Does the department require a particular technology or a live hosted link?

Which report format and diagrams does the department expect?

## Claude Code build prompt

Export this document as Markdown, save it as PRD.md in an empty folder, open Claude Code there and paste this prompt.

Read PRD.md fully. Build the complete Home Kitchen Manager website exactly as it describes: all 18 pages, 10 features, 9 tables, APIs and business rules.

Do all setup, installs, coding and testing yourself. The student is a beginner, so use plain JavaScript, short files, clear names and simple comments.

Rules: - React + Vite + Tailwind frontend, Node + Express backend, SQLite created automatically on first run. No API keys or paid services. - One command installs everything, and one command starts the whole project. - Do all money calculations in the backend, in one well-tested file. - Check portions and save the order in one database transaction. - Get the kitchen from the logged-in user, never from the request. - Generate secrets and the demo admin password on first run. Save them in a local file that Git ignores. - Add fictional demo data: 2 kitchens, 8 dishes, 4 weeks of orders. - Use a warm, clean design that works on phones. No fake reviews or statistics.

Build in the six stages of the build plan. After each stage, run the tests, fix every failure and give a short summary in simple English.

At the end:

1. Run test cases T1 to T12 and show the real results.
2. Create README.md with setup steps.
3. Create an ER diagram, use case diagram and order flow diagram.
4. Create VIVA.md in very simple English: explain each module, then give 40 likely viva questions with answers.

If something in the PRD is unclear, choose the simplest option and list it in DECISIONS.md. Start with a short plan.
