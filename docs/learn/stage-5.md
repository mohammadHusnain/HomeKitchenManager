# Stage 5: what to understand

**The path of one request.** The browser sends `POST /api/dishes`. In order:

1. `app.js`: security headers, then the check that the request came from our own website.
2. `middleware/session.js`: reads the login cookie and finds the user and the kitchen in the database.
3. `routes/owner.js`: checks the values with `shared/schemas.js` and calls a service.
4. `services/dishes.js`: the business rules, such as the 10 dishes of the Free plan.
5. `db/dishes.js`: the SQL.
6. If anything throws an `AppError`, `middleware/errors.js` turns it into the error shape.

**Why two customers cannot buy the last portion.** `placeOrder` runs inside `transaction()`. It starts with `BEGIN IMMEDIATE`, which means "only I may write now". Checking the portions and saving the order happen together. The second customer waits, then sees 0 portions left.

**Why portions are never stored.** The number sold is counted from the orders every time. A cancelled order is simply not counted, so its portions are back without any extra code.

**Why old reports never change.** Each order row keeps its own `saved_price_paisa` and `saved_cost_paisa`. Reports read these, not today's dish.

**Prepared statements.** Values go in through `?`. The database never reads them as SQL, so `' OR 1=1` is only a strange name.

**Passwords.** bcrypt turns a password into a hash that cannot be turned back. It is slow on purpose, which makes guessing expensive.

**The cookie.** `HttpOnly`: scripts cannot read it. `SameSite=Lax`: other websites cannot send it with a form. `Secure`: only over HTTPS, switched on with `SITE_HTTPS=true`.

**Another kitchen's order gives 404, not 403.** 403 would confirm that the order exists.

## Questions to practice

1. What happens if the server stops in the middle of saving an order?
2. Where is the closing time checked, and why not only on the page?
3. Which file would you change to add a new order status?
4. Why does the login answer take equally long for an unknown email?
5. How do the tests travel to 1 January 2027?
