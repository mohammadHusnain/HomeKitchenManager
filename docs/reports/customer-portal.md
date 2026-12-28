# Customer portal report

**Verdict: Ready with known issues.** Two things need the student's own accounts and were **not run**: a real email, and a real login with Google. Every test with its result is in [TEST_REPORT.md](../TEST_REPORT.md). The plan is in [CUSTOMER_PORTAL.md](../CUSTOMER_PORTAL.md).

## What was built

| Asked for | Where |
| --- | --- |
| At most five main pages | Home, Menu, Orders (with cart, checkout and tracking), Messages, Profile |
| Email and password with real verification | `/join`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Login with Google | `backend/src/services/google.js`. The button appears when a client ID is set |
| Profile | Name, phone, addresses, password, log out. The picture comes from Google |
| Menu, cart, checkout | Dishes and prices from the kitchens. One order for each kitchen and day |
| History and live tracking | Every step with its time |
| Live messages | Customer with the cook of an order, and customer with the support team |
| Owner and admin side | **Messages** in the kitchen's app, **Support** in the admin's app. The same page and the same data |
| Notifications | The bell, for customers, cooks and the admin. Saved in the database |
| Kitchens | A list of all kitchens, the menu of each, and a conversation with its cook before an order |
| Own photos | The cook uploads a photo in the dish editor |
| Database | Eight new tables. An old database is updated at the start, after a copy was saved |

## What it was joined to

There is still one login, one table of orders, one set of order rules and one menu. A portal order appears in the kitchen's **Orders** at once. Guests can still order without an account.

## Problems found and repaired

Nine, B11 to B19 in the test report. The most useful one: on phones the first page was slow (3.3 s, 509 KB), because every dish had a photo as wide as the screen.

## What it cannot do

- Live events work inside one running program (D128).
- No files in messages, no upload of a profile picture, no online payment.
- A price agreed in a conversation is not changed by itself. The cook changes the price of the dish (D141).
- No offers and no ratings, because the product has none. Nothing was invented.
- Firefox, Safari, a real phone and a screen reader were not tried.

## For the student

1. Run `npm install` once. Two packages are new.
2. For real emails and Google, follow "Settings" in the [README](../../README.md). Never share the file `.env`.
3. Read questions 40 to 55 in [VIVA.md](../VIVA.md) with the code open.
