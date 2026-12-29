# API contract

87 operations and one WebSocket. The frontend and the backend both follow this file, and `tests/api/contract.test.js` compares every example with a real answer. If it turns out to be wrong, fix it here first and note why in [DECISIONS.md](DECISIONS.md).

All names, phone numbers and prices in the examples are fictional.

## Rules for every API

- Every address starts with `/api`. Requests and responses are JSON, except the CSV download.
- Money is a whole number of paisa, and its name ends in `_paisa`. Rs 400 is `40000`.
- Dates are `YYYY-MM-DD` in Pakistan time. Times such as `created_at` are UTC, for example `2026-12-28T09:15:00.000Z`.
- Text is trimmed before it is checked. Unknown fields are ignored (D67).
- Login is a cookie named `session`. The browser sends it by itself.
- The backend finds the kitchen from the logged-in user. No owner API accepts a kitchen id.

### The error shape

```json
{ "error": { "code": "SOLD_OUT", "message": "Only 5 portions left.", "fields": {} } }
```

`message` can be shown to the user. `fields` holds a message for each wrong field, such as `{ "email": "Enter a valid email." }`. A field inside a list uses its position: `items.0.quantity`.

### Common errors

Each API below lists its own errors. These groups also apply, and are not repeated.

| Group | Status | Code | Message |
| --- | --- | --- | --- |
| Every API | 500 | `SERVER_ERROR` | Something went wrong on our side. Please try again. |
| Every POST, PUT, PATCH and DELETE | 403 | `BAD_ORIGIN` | This request did not come from this website. |
| Every POST, PUT and PATCH with a body | 400 | `BAD_JSON` | The request could not be read. |
| Every POST, PUT and PATCH with a body | 413 | `TOO_LARGE` | This request is too large. |
| Any other address | 404 | `NOT_FOUND` | This address does not exist. |
| Logged in, Owner, Customer, Rider and Admin APIs | 401 | `NOT_LOGGED_IN` | Please log in to continue. |
| Owner, Customer, Rider and Admin APIs | 403 | `NOT_ALLOWED` | Your account cannot open this page. |

`VALIDATION_FAILED` always has status 400 and the message "Please check the marked fields."

### Shared validation

| Kind | Rule |
| --- | --- |
| Person, kitchen, dish or ingredient name | 1 to 80 characters |
| Email | A valid address, up to 254 characters, saved in small letters |
| Password | 8 to 72 bytes |
| Phone | `03XXXXXXXXX` or `+923XXXXXXXXX`; spaces and dashes are removed; saved as `+923XXXXXXXXX` |
| Money | Whole number of paisa, 0 to 100000000 (Rs 1,000,000) |
| Week | Any date. The backend uses the Monday of that week. If missing, this week |

---

## Accounts

### 1. POST /auth/signup

**Access:** Public. Creates an owner and her empty kitchen. It does not log in (D159).

| Field | Rule |
| --- | --- |
| `owner_name` | Required name |
| `kitchen_name` | Required name |
| `place` | Required. The id of an area in `shared/places.js`, such as `shahkot/chak-82-rb` |
| `email` | Required email that can receive mail (D149) |
| `password` | Required password |

**Success: 201**

```json
{
  "user": { "id": 2, "name": "Ayesha Khan", "email": "ayesha@example.com", "role": "owner", "picture_url": "" },
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10,
    "delivery_fee_paisa": 0, "closing_time": "21:00", "menu_theme": "aubergine", "plan": "free", "is_active": true, "address": ""
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `EMAIL_TAKEN` | An account with this email already exists. Try logging in. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 2. POST /auth/login

**Access:** Public. For customers, owners and the admin.

| Field | Rule |
| --- | --- |
| `email` | Required |
| `password` | Required |

**Success: 200**, and sets the login cookie for 7 days. `kitchen` is `null` for a customer and for the admin.

```json
{
  "user": { "id": 1, "name": "Admin", "email": "admin@homekitchen.test", "role": "admin", "picture_url": "" },
  "kitchen": null
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 401 | `WRONG_LOGIN` | The email or password is wrong. |
| 403 | `EMAIL_NOT_VERIFIED` | Please confirm your email first. Open the link that we sent you. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

`WRONG_LOGIN` is the same for an unknown email and a wrong password. `EMAIL_NOT_VERIFIED` comes only after the right password, and only with the setting `EMAIL_CONFIRMATION=true`.

### 3. POST /auth/logout

**Access:** Logged in. No request fields.

**Success: 200**, removes the login cookie and ends the session on the server, so a copied cookie stops working too.

```json
{ "result": "logged_out" }
```

Errors: common errors only.

### 4. GET /auth/me

**Access:** Logged in. No request fields. Tells the page who is logged in.

**Success: 200**

```json
{
  "user": { "id": 2, "name": "Ayesha Khan", "email": "ayesha@example.com", "role": "owner", "picture_url": "" },
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10,
    "delivery_fee_paisa": 10000, "closing_time": "21:00", "menu_theme": "coriander", "plan": "free", "is_active": true, "address": ""
  }
}
```

Errors: common errors only.

---

## Public menu, ordering and tracking

No public API returns a cost or a profit.

### 5. GET /public/kitchens/:slug/menu

**Access:** Public. Seven days starting today (D26). No request fields.

**Success: 200.** `days` always has 7 entries; two are shown here.

```json
{
  "kitchen": {
    "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10, "phone": "+923001234567",
    "delivery_fee_paisa": 10000, "menu_theme": "coriander", "is_demo": false
  },
  "ordering": { "is_open": true, "reason": null },
  "days": [
    { "date": "2026-12-28", "closes_at": "2026-12-27T21:00:00+05:00", "is_closed": true, "items": [] },
    {
      "date": "2026-12-29", "closes_at": "2026-12-28T21:00:00+05:00", "is_closed": false,
      "items": [
        {
          "menu_item_id": 11, "dish_name": "Chicken biryani", "category": "rice", "description": "Served with raita.", "photo": "chicken-biryani",
          "price_paisa": 40000, "portions_left": 5
        }
      ]
    }
  ]
}
```

When a Free kitchen has used its 50 orders, the menu is still returned, with:

```json
{ "ordering": { "is_open": false, "reason": "MONTH_LIMIT_REACHED" } }
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `KITCHEN_NOT_FOUND` | This menu is not available. Please check the link with the kitchen. |

A switched-off kitchen gives the same 404 (D57).

### 6. POST /public/kitchens/:slug/orders

**Access:** Public. Places one order for one delivery day.

| Field | Rule |
| --- | --- |
| `delivery_date` | Required date |
| `customer_name` | Required name |
| `phone` | Required phone |
| `place` | Required. The id of an area in `shared/places.js`, such as `shahkot/chak-82-rb` |
| `address` | Required, 5 to 300 characters |
| `items` | 1 to 30 rows, each dish once |
| `items[].menu_item_id` | Required id of a dish on that day's menu |
| `items[].quantity` | Whole number, 1 to 100 |

Prices or totals sent by the browser are ignored.

**Success: 201**

```json
{
  "order": {
    "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "reference": "HK-7K2M9QXA", "status": "new", "payment_status": "unpaid", "delivery_date": "2026-12-29",
    "created_at": "2026-12-28T09:15:00.000Z",
    "items": [{ "dish_name": "Chicken biryani", "quantity": 3, "price_paisa": 40000, "line_total_paisa": 120000 }], "subtotal_paisa": 120000, "delivery_fee_paisa": 10000,
    "total_paisa": 130000, "can_cancel": true,
    "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "menu_theme": "coriander" }, "delivery_status": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `KITCHEN_NOT_FOUND` | This menu is not available. Please check the link with the kitchen. |
| 409 | `MONTH_LIMIT_REACHED` | This kitchen is not taking more orders this month. |
| 409 | `DAY_CLOSED` | Orders for this day are closed. Please pick another day. |
| 409 | `TOO_FAR` | Ayesha's Kitchen does not deliver to Chak 26 RB, Shahkot. |
| 409 | `ITEM_NOT_AVAILABLE` | A dish in your order is no longer on this day's menu. |
| 409 | `SOLD_OUT` | Only 5 portions left. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

`SOLD_OUT` names the row, so the page can mark it. With no portions left, the message is "This dish is sold out."

```json
{ "error": { "code": "SOLD_OUT", "message": "Only 5 portions left.", "fields": { "items.0.quantity": "Only 5 portions left." } } }
```

### 7. GET /public/orders/:code

**Access:** Public, for anyone with the code. No request fields. Never returns the customer's name, phone or address (D41).

**Success: 200**

```json
{
  "order": {
    "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "reference": "HK-7K2M9QXA", "status": "accepted", "payment_status": "unpaid", "delivery_date": "2026-12-29",
    "created_at": "2026-12-28T09:15:00.000Z",
    "items": [{ "dish_name": "Chicken biryani", "quantity": 3, "price_paisa": 40000, "line_total_paisa": 120000 }], "subtotal_paisa": 120000, "delivery_fee_paisa": 10000,
    "total_paisa": 130000, "can_cancel": false,
    "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "menu_theme": "coriander" }, "delivery_status": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `ORDER_NOT_FOUND` | We could not find an order with this code. Please check the link. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 8. POST /public/orders/:code/cancel

**Access:** Public, for anyone with the code. No request fields. Works only while the order is New.

**Success: 200**

```json
{
  "order": {
    "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "reference": "HK-7K2M9QXA", "status": "cancelled", "payment_status": "unpaid", "delivery_date": "2026-12-29",
    "created_at": "2026-12-28T09:15:00.000Z",
    "items": [{ "dish_name": "Chicken biryani", "quantity": 3, "price_paisa": 40000, "line_total_paisa": 120000 }], "subtotal_paisa": 120000, "delivery_fee_paisa": 10000,
    "total_paisa": 130000, "can_cancel": false,
    "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "menu_theme": "coriander" }, "delivery_status": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `ORDER_NOT_FOUND` | We could not find an order with this code. Please check the link. |
| 409 | `CANNOT_CANCEL` | The kitchen has already answered this order. Please call them to change it. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 9. POST /public/contact

**Access:** Public. Sends a message that the admin can read.

| Field | Rule |
| --- | --- |
| `name` | Required name |
| `email` | Required email |
| `message` | Required, 10 to 2000 characters |

**Success: 201**

```json
{ "result": "sent" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

---

## Ingredients

### 10. GET /ingredients

**Access:** Owner. No request fields. Hidden ingredients are left out. Sorted by name.

**Success: 200.** `dish_count` is the number of visible dishes that use it.

```json
{
  "ingredients": [
    { "id": 1, "name": "Chicken", "unit": "kg", "unit_price_paisa": 65000, "dish_count": 3 },
    { "id": 2, "name": "Rice", "unit": "kg", "unit_price_paisa": 35000, "dish_count": 1 }
  ]
}
```

Errors: common errors only.

### 11. POST /ingredients

**Access:** Owner.

| Field | Rule |
| --- | --- |
| `name` | Required name, not already used by a visible ingredient |
| `unit` | One of `kg`, `gram`, `litre`, `ml`, `piece`, `dozen`, `pack` |
| `unit_price_paisa` | Required money |

**Success: 201**

```json
{ "ingredient": { "id": 1, "name": "Chicken", "unit": "kg", "unit_price_paisa": 65000, "dish_count": 0 } }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `NAME_TAKEN` | You already have an ingredient with this name. |

### 12. PUT /ingredients/:id

**Access:** Owner. The same fields as `POST /ingredients`, all required. A new price changes the cost of every dish that uses it. Old orders keep their saved cost.

**Success: 200**

```json
{ "ingredient": { "id": 1, "name": "Chicken", "unit": "kg", "unit_price_paisa": 70000, "dish_count": 3 } }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this ingredient. |
| 409 | `NAME_TAKEN` | You already have an ingredient with this name. |
| 409 | `UNIT_IN_USE` | A recipe uses this unit. Add a new ingredient instead. |

### 13. DELETE /ingredients/:id

**Access:** Owner. No request fields. An ingredient in any recipe is hidden. One that was never used is deleted.

**Success: 200.** `result` is `hidden` or `deleted`.

```json
{ "result": "hidden" }
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this ingredient. |

---

## Dishes

### 14. GET /dishes

**Access:** Owner. No request fields. Hidden dishes are left out. The page does the sorting.

**Success: 200.** `dish_limit` is `null` on the Pro plan.

```json
{
  "dishes": [
    {
      "id": 4, "name": "Chicken biryani", "category": "rice", "description": "Served with raita.", "photo": "chicken-biryani",
      "price_paisa": 40000, "portions_per_batch": 10, "packaging_cost_paisa": 2000, "other_cost_paisa": 1500,
      "costing": {
        "batch_cost_paisa": 230000, "ingredient_cost_paisa": 23000, "cost_paisa": 26500,
        "profit_paisa": 13500, "margin_percent": 33.75, "is_loss": false
      }
    }
  ],
  "active_count": 1,
  "dish_limit": 10
}
```

`ingredient_cost_paisa`, `cost_paisa` and `profit_paisa` are for one portion.

Errors: common errors only.

### 15. POST /dishes

**Access:** Owner. Adds a dish with its recipe.

| Field | Rule |
| --- | --- |
| `name` | Required name, not already used by a visible dish |
| `category` | One of `rice`, `curry`, `barbecue`, `bread`, `sweets`, `drinks` |
| `description` | Up to 300 characters, may be empty |
| `price_paisa` | Required money, above 0 |
| `portions_per_batch` | Whole number, 1 to 1000 |
| `packaging_cost_paisa` | Required money |
| `other_cost_paisa` | Required money |
| `recipe` | 1 to 50 rows, each ingredient once |
| `recipe[].ingredient_id` | Required id of the owner's visible ingredient |
| `recipe[].quantity` | Above 0, up to 100000, at most 3 decimal places |

**Success: 201**

```json
{
  "dish": {
    "id": 4, "name": "Chicken biryani", "category": "rice", "description": "Served with raita.", "photo": "chicken-biryani",
    "price_paisa": 40000, "portions_per_batch": 10, "packaging_cost_paisa": 2000, "other_cost_paisa": 1500,
    "recipe": [
      { "ingredient_id": 1, "ingredient_name": "Chicken", "unit": "kg", "unit_price_paisa": 65000, "quantity": 2, "line_cost_paisa": 130000, "is_hidden": false },
      { "ingredient_id": 2, "ingredient_name": "Rice", "unit": "kg", "unit_price_paisa": 35000, "quantity": 1.5, "line_cost_paisa": 52500, "is_hidden": false },
      { "ingredient_id": 3, "ingredient_name": "Cooking oil", "unit": "litre", "unit_price_paisa": 55000, "quantity": 0.3, "line_cost_paisa": 16500, "is_hidden": false },
      { "ingredient_id": 4, "ingredient_name": "Vegetables and yogurt", "unit": "kg", "unit_price_paisa": 20000, "quantity": 1, "line_cost_paisa": 20000, "is_hidden": false },
      { "ingredient_id": 5, "ingredient_name": "Spice mix", "unit": "pack", "unit_price_paisa": 11000, "quantity": 1, "line_cost_paisa": 11000, "is_hidden": false }
    ],
    "costing": {
      "batch_cost_paisa": 230000, "ingredient_cost_paisa": 23000, "cost_paisa": 26500,
      "profit_paisa": 13500, "margin_percent": 33.75, "is_loss": false
    }
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 403 | `DISH_LIMIT_REACHED` | The Free plan allows 10 active dishes. Upgrade to Pro or delete a dish. |
| 409 | `NAME_TAKEN` | You already have a dish with this name. |

An unknown, hidden or other kitchen's ingredient gives `VALIDATION_FAILED` with `"recipe.0.ingredient_id": "Pick one of your ingredients."` A price below cost is saved, with `is_loss` set to `true`.

### 72. POST /dishes/photo

**Access:** Owner. The body is the photo itself: JPG, PNG or WebP, up to 3 MB. The browser makes it smaller first. The backend looks at the first bytes, not at the name.

**Success: 201.** Send this name as `photo` when you save the dish. The photo is then at `/uploads/<name>`. A photo that no dish uses is deleted after a day.

```json
{ "photo": "upload-1-Yk3v0Wq8b1sT5n7xZ2cR4mA6pL9dE0fG1hJ3kM5oQ7u.jpg" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `NOT_A_PHOTO` | Choose a photo in the format JPG, PNG or WebP. |
| 413 | `TOO_LARGE` | This request is too large. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 16. GET /dishes/:id

**Access:** Owner. No request fields. Also returns a hidden dish.

**Success: 200**

```json
{
  "dish": {
    "id": 7, "name": "Raita", "category": "curry", "description": "", "photo": "",
    "price_paisa": 5000, "portions_per_batch": 5, "packaging_cost_paisa": 500, "other_cost_paisa": 0,
    "recipe": [
      { "ingredient_id": 4, "ingredient_name": "Vegetables and yogurt", "unit": "kg", "unit_price_paisa": 20000, "quantity": 1.5, "line_cost_paisa": 30000, "is_hidden": false }
    ],
    "costing": {
      "batch_cost_paisa": 30000, "ingredient_cost_paisa": 6000, "cost_paisa": 6500,
      "profit_paisa": -1500, "margin_percent": -30, "is_loss": true
    }
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this dish. |

### 17. PUT /dishes/:id

**Access:** Owner. The same fields as `POST /dishes`, all required. The new recipe replaces the old one. A hidden ingredient that is already in this recipe may stay. A hidden dish gives `NOT_FOUND`. Old orders and reports do not change.

**Success: 200**

```json
{
  "dish": {
    "id": 7, "name": "Raita", "category": "curry", "description": "", "photo": "",
    "price_paisa": 10000, "portions_per_batch": 5, "packaging_cost_paisa": 500, "other_cost_paisa": 0,
    "recipe": [
      { "ingredient_id": 4, "ingredient_name": "Vegetables and yogurt", "unit": "kg", "unit_price_paisa": 20000, "quantity": 1.5, "line_cost_paisa": 30000, "is_hidden": false }
    ],
    "costing": {
      "batch_cost_paisa": 30000, "ingredient_cost_paisa": 6000, "cost_paisa": 6500,
      "profit_paisa": 3500, "margin_percent": 35, "is_loss": false
    }
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this dish. |
| 409 | `NAME_TAKEN` | You already have a dish with this name. |

### 18. DELETE /dishes/:id

**Access:** Owner. No request fields. A dish that was ever on a menu is hidden. One that never was is deleted.

**Success: 200.** `result` is `hidden` or `deleted`.

```json
{ "result": "deleted" }
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this dish. |

### 19. GET /dishes/:id/suggested-price

**Access:** Owner. Suggests a price for the saved recipe.

| Query | Rule |
| --- | --- |
| `margin` | Required whole number, 1 to 90 |

**Success: 200**, for `?margin=40`

```json
{ "margin_percent": 40, "cost_paisa": 26500, "suggested_price_paisa": 45000 }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this dish. |

---

## Weekly menu

### 20. GET /menu

**Access:** Owner.

| Query | Rule |
| --- | --- |
| `week` | Optional week |

**Success: 200.** `days` always has 7 entries, Monday to Sunday; one is shown here.

```json
{
  "week_start": "2026-12-28",
  "week_end": "2027-01-03",
  "share_path": "/k/ayeshas-kitchen",
  "days": [
    {
      "date": "2026-12-29", "is_past": false, "closes_at": "2026-12-28T21:00:00+05:00", "is_closed": false,
      "items": [
        {
          "id": 11, "dish_id": 4, "dish_name": "Chicken biryani", "category": "rice", "photo": "chicken-biryani", "price_paisa": 40000,
          "is_hidden": false, "portion_limit": 20, "portions_ordered": 15, "portions_left": 5
        }
      ]
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 21. POST /menu

**Access:** Owner. Puts a dish on a day.

| Field | Rule |
| --- | --- |
| `dish_id` | Required id of the owner's visible dish |
| `menu_date` | Required date, today or later |
| `portion_limit` | Whole number, 1 to 1000 |

**Success: 201**

```json
{
  "menu_item": {
    "id": 11, "dish_id": 4, "dish_name": "Chicken biryani", "category": "rice", "photo": "chicken-biryani", "price_paisa": 40000,
    "is_hidden": false, "portion_limit": 20, "portions_ordered": 0, "portions_left": 20
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this dish. |
| 409 | `DAY_PASSED` | This day has passed, so its menu cannot change. |
| 409 | `ALREADY_ON_MENU` | This dish is already on this day. Change its limit instead. |

### 22. PUT /menu/:id

**Access:** Owner. Changes a portion limit.

| Field | Rule |
| --- | --- |
| `portion_limit` | Whole number, 0 to 1000, not below the portions already ordered |

**Success: 200**

```json
{
  "menu_item": {
    "id": 11, "dish_id": 4, "dish_name": "Chicken biryani", "category": "rice", "photo": "chicken-biryani", "price_paisa": 40000,
    "is_hidden": false, "portion_limit": 25, "portions_ordered": 15, "portions_left": 10
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this menu dish. |
| 409 | `DAY_PASSED` | This day has passed, so its menu cannot change. |
| 409 | `LIMIT_TOO_LOW` | Customers already ordered 15 portions. The limit cannot be lower. |

### 23. DELETE /menu/:id

**Access:** Owner. No request fields. Removes a dish from a day, if nobody ever ordered it.

**Success: 200**

```json
{ "result": "deleted" }
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this menu dish. |
| 409 | `DAY_PASSED` | This day has passed, so its menu cannot change. |
| 409 | `HAS_ORDERS` | This dish has orders. Lower its limit to stop new ones. |

### 24. POST /menu/copy-last-week

**Access:** Owner. Copies the week before into the chosen week.

| Field | Rule |
| --- | --- |
| `week` | Optional week to copy into |

**Success: 200.** `reason` is `hidden`, `already_there` or `day_passed`.

```json
{
  "week_start": "2026-12-28",
  "copied_count": 6,
  "skipped": [{ "dish_name": "Beef nihari", "date": "2026-12-30", "reason": "hidden" }]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `NOTHING_TO_COPY` | Last week's menu is empty. |

---

## Orders

### 25. GET /orders

**Access:** Owner.

| Query | Rule |
| --- | --- |
| `date` | Optional date. If missing, today and later (D46) |
| `status` | Optional: `new`, `accepted`, `cooking`, `ready`, `on_the_way`, `delivered`, `rejected`, `cancelled`, `failed` or `returned` |

**Success: 200.** `days` counts accepted and cooking orders (D45), and does not change with the status filter. New orders come first, then the earliest delivery day, then the oldest order.

```json
{
  "days": [{ "date": "2026-12-29", "portions_to_cook": 12, "dishes": [{ "dish_name": "Chicken biryani", "portions": 12 }] }],
  "orders": [
    {
      "id": 31, "reference": "HK-7K2M9QXA", "customer_name": "Bilal Ahmed", "phone": "+923011234567", "area": "Shahkot city", "delivery_date": "2026-12-29", "status": "new",
      "payment_status": "unpaid", "portions": 3, "total_paisa": 130000, "created_at": "2026-12-28T09:15:00.000Z",
      "next_statuses": ["accepted", "rejected"], "delivery_status": null, "rider_name": null
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 26. GET /orders/:id

**Access:** Owner. No request fields.

**Success: 200**

```json
{
  "order": {
    "id": 31, "reference": "HK-7K2M9QXA", "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "has_account": true, "instructions": "Please ring twice.",
    "customer_name": "Bilal Ahmed", "phone": "+923011234567", "area": "Shahkot city", "address": "House 12, Street 4", "delivery_date": "2026-12-29", "status": "new",
    "payment_status": "unpaid", "created_at": "2026-12-28T09:15:00.000Z",
    "items": [
      {
        "id": 52, "dish_name": "Chicken biryani", "quantity": 3, "saved_price_paisa": 40000, "saved_cost_paisa": 26500, "line_total_paisa": 120000, "profit_paisa": 40500
      }
    ],
    "subtotal_paisa": 120000, "delivery_fee_paisa": 10000, "total_paisa": 130000,
    "next_statuses": ["accepted", "rejected"],
    "history": [{ "status": "new", "created_at": "2026-12-28T09:15:00.000Z" }],
    "events": [
      { "id": 10, "event": "new", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": null, "actor_role": "customer", "rider_name": null },
      { "id": 11, "event": "accepted", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null }
    ],
    "delivery": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this order. |

Another kitchen's order gives the same 404.

### 27. PATCH /orders/:id/status

**Access:** Owner. Moves an order one step, rejects it or cancels it.

| Field | Rule |
| --- | --- |
| `status` | `accepted`, `cooking`, `ready`, `on_the_way`, `delivered`, `rejected`, `cancelled` or `returned` |
| `reason` | Up to 300 characters. Required to cancel an order that is cooking or ready |

| From | Allowed next |
| --- | --- |
| `new` | `accepted`, `rejected` |
| `accepted` | `cooking`, `cancelled` |
| `cooking` | `ready`, `cancelled` |
| `ready` | `on_the_way` and `delivered` (the kitchen brings it itself, or the customer picks it up), `cancelled` |
| `ready`, after a rider accepted | `cancelled` |
| `on_the_way` | `delivered`. None while a rider has it |
| `failed`, while the rider brings it back | `returned` |
| `delivered`, `rejected`, `cancelled`, `returned` | None |

`ready` also asks the rider of the city (D168).

**Success: 200.** The full order, as in `GET /orders/:id`.

```json
{
  "order": {
    "id": 31, "reference": "HK-7K2M9QXA", "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "has_account": true, "instructions": "Please ring twice.",
    "customer_name": "Bilal Ahmed", "phone": "+923011234567", "area": "Shahkot city", "address": "House 12, Street 4", "delivery_date": "2026-12-29", "status": "accepted",
    "payment_status": "unpaid", "created_at": "2026-12-28T09:15:00.000Z",
    "items": [
      {
        "id": 52, "dish_name": "Chicken biryani", "quantity": 3, "saved_price_paisa": 40000, "saved_cost_paisa": 26500, "line_total_paisa": 120000, "profit_paisa": 40500
      }
    ],
    "subtotal_paisa": 120000, "delivery_fee_paisa": 10000, "total_paisa": 130000,
    "next_statuses": ["cooking", "cancelled"],
    "history": [{ "status": "new", "created_at": "2026-12-28T09:15:00.000Z" }, { "status": "accepted", "created_at": "2026-12-28T10:05:00.000Z" }],
    "events": [
      { "id": 10, "event": "new", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": null, "actor_role": "customer", "rider_name": null },
      { "id": 11, "event": "accepted", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null }
    ],
    "delivery": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this order. |
| 409 | `STATUS_NOT_ALLOWED` | This order is New. It can only be accepted or rejected. |

The message names the order's real status and its allowed next steps.

### 28. PATCH /orders/:id/payment

**Access:** Owner. Allowed at any status (D44).

| Field | Rule |
| --- | --- |
| `payment_status` | `paid` or `unpaid` |

**Success: 200.** The full order, as in `GET /orders/:id`.

```json
{
  "order": {
    "id": 31, "reference": "HK-7K2M9QXA", "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "has_account": true, "instructions": "Please ring twice.",
    "customer_name": "Bilal Ahmed", "phone": "+923011234567", "area": "Shahkot city", "address": "House 12, Street 4", "delivery_date": "2026-12-29", "status": "delivered",
    "payment_status": "paid", "created_at": "2026-12-28T09:15:00.000Z",
    "items": [
      {
        "id": 52, "dish_name": "Chicken biryani", "quantity": 3, "saved_price_paisa": 40000, "saved_cost_paisa": 26500, "line_total_paisa": 120000, "profit_paisa": 40500
      }
    ],
    "subtotal_paisa": 120000, "delivery_fee_paisa": 10000, "total_paisa": 130000,
    "next_statuses": [],
    "history": [{ "status": "new", "created_at": "2026-12-28T09:15:00.000Z" }, { "status": "delivered", "created_at": "2026-12-28T10:05:00.000Z" }],
    "events": [
      { "id": 3, "event": "new", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": null, "actor_role": "customer", "rider_name": null },
      { "id": 4, "event": "accepted", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null },
      { "id": 5, "event": "cooking", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null },
      { "id": 6, "event": "ready", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null },
      {
        "id": 7, "event": "rider_pending", "reason": "Shahkot has no rider.", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": null, "actor_role": "system",
        "rider_name": null
      },
      { "id": 8, "event": "self_delivery", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null },
      { "id": 9, "event": "delivered", "reason": "", "created_at": "2026-12-29T04:00:00.000Z", "actor_name": "Test Owner", "actor_role": "owner", "rider_name": null }
    ],
    "delivery": {
      "status": "cancelled", "city": "Shahkot", "changed_at": "2026-12-29T04:00:00.000Z", "rider": null, "location": null,
      "pickup": { "lat": 31.578, "lng": 73.477 },
      "dropoff": { "lat": 31.578, "lng": 73.477 }
    }
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this order. |

---

## Reports

### 29. GET /reports/dashboard

**Access:** Owner. No request fields.

**Success: 200.** `new_orders` holds every order that waits for an answer, for any day. `best_dish` is `null` until something is delivered this week. `first_steps` says what a new kitchen has already done.

```json
{
  "today": "2026-12-28",
  "first_steps": { "ingredients": true, "dish": true, "details": true, "menu": true },
  "today_orders_count": 4,
  "portions_to_cook": 12,
  "dishes_to_cook": [{ "dish_name": "Chicken biryani", "portions": 12 }],
  "new_orders": [
    { "id": 31, "customer_name": "Bilal Ahmed", "delivery_date": "2026-12-29", "portions": 3, "total_paisa": 130000 }
  ],
  "week": {
    "week_start": "2026-12-28", "week_end": "2027-01-03", "orders_count": 14, "portions": 40,
    "revenue_paisa": 1600000, "cost_paisa": 1060000, "profit_paisa": 540000, "margin_percent": 33.75
  },
  "best_dish": { "dish_id": 4, "dish_name": "Chicken biryani", "profit_paisa": 540000 }
}
```

`today_orders_count` leaves out rejected and cancelled orders. `week` counts delivered orders only.

Errors: common errors only.

### 30. GET /reports/weekly

**Access:** Owner. Delivered orders only. The delivery fee is not included.

| Query | Rule |
| --- | --- |
| `week` | Optional week |

**Success: 200.** Dishes are sorted by profit, highest first. `margin_percent` is `null` when there is no revenue.

```json
{
  "week_start": "2026-12-28",
  "week_end": "2027-01-03",
  "totals": {
    "orders_count": 14, "portions": 40, "revenue_paisa": 1600000, "cost_paisa": 1060000,
    "profit_paisa": 540000, "margin_percent": 33.75
  },
  "dishes": [
    {
      "dish_id": 4, "dish_name": "Chicken biryani", "portions": 40, "revenue_paisa": 1600000, "cost_paisa": 1060000,
      "profit_paisa": 540000, "margin_percent": 33.75, "is_loss": false
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 31. GET /reports/weekly.csv

**Access:** Owner on the Pro plan. The same numbers as `GET /reports/weekly`, in rupees.

| Query | Rule |
| --- | --- |
| `week` | Optional week |

**Success: 200**, type `text/csv; charset=utf-8`, file name `profit-2026-12-28.csv`

```csv
Dish,Portions,Revenue (Rs),Cost (Rs),Profit (Rs),Margin (%)
Chicken biryani,40,16000.00,10600.00,5400.00,33.75
Total,40,16000.00,10600.00,5400.00,33.75
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 403 | `PRO_ONLY` | CSV download is part of the Pro plan. |

---

## Kitchen settings

### 32. GET /kitchen

**Access:** Owner. No request fields.

**Success: 200.** Both limits are `null` on the Pro plan.

```json
{
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10,
    "delivery_fee_paisa": 10000, "closing_time": "21:00", "menu_theme": "coriander", "plan": "free", "is_active": true, "address": ""
  },
  "usage": { "active_dishes": 6, "dish_limit": 10, "orders_this_month": 23, "order_limit": 50 }
}
```

Errors: common errors only.

### 33. PUT /kitchen

**Access:** Owner. All fields are required. The slug, plan and on/off switch cannot be changed here.

| Field | Rule |
| --- | --- |
| `name` | Required name |
| `phone` | Phone, or empty |
| `place` | Required. The id of an area in `shared/places.js`, such as `shahkot/chak-82-rb` |
| `address` | Optional, up to 200 characters. Only a rider sees it |
| `delivery_km` | 3, 5, 10, 15, 20 or 30. Customers farther away cannot order |
| `delivery_fee_paisa` | Required money |
| `closing_time` | `HH:MM`, from `00:00` to `23:59` |
| `menu_theme` | One of `aubergine`, `coriander`, `indigo`, `brick`, `teal`, `charcoal` |

`area` in the answer is the name of the place.

**Success: 200**

```json
{
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10,
    "delivery_fee_paisa": 15000, "closing_time": "20:00", "menu_theme": "teal", "plan": "free", "is_active": true, "address": ""
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 34. POST /kitchen/demo-upgrade

**Access:** Owner. Switches the plan. It never asks for money or card details.

| Field | Rule |
| --- | --- |
| `plan` | `free` or `pro` |

**Success: 200**

```json
{
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "+923001234567", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10,
    "delivery_fee_paisa": 10000, "closing_time": "21:00", "menu_theme": "coriander", "plan": "pro", "is_active": true, "address": ""
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

---

## Admin

### 35. GET /admin/overview

**Access:** Admin. No request fields.

**Success: 200**

```json
{
  "kitchens": { "total": 2, "active": 2, "switched_off": 0 },
  "plans": { "free": 1, "pro": 1 },
  "orders": { "total": 64, "this_month": 41 }
}
```

Errors: common errors only.

### 36. GET /admin/messages

**Access:** Admin. No request fields. Newest first.

**Success: 200**

```json
{
  "messages": [
    { "id": 3, "name": "Sana Malik", "email": "sana@example.com", "message": "Can I use this for my bakery?", "created_at": "2026-12-27T14:02:00.000Z" }
  ]
}
```

Errors: common errors only.

### 37. GET /admin/kitchens

**Access:** Admin. Sorted by name.

| Query | Rule |
| --- | --- |
| `search` | Optional, up to 80 characters. Matches the kitchen name, area, owner name or email |

**Success: 200**

```json
{
  "kitchens": [
    {
      "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city",
      "owner_name": "Ayesha Khan", "owner_email": "ayesha@example.com", "plan": "free", "is_active": true, "orders_count": 38
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 38. PATCH /admin/kitchens/:id/active

**Access:** Admin. Switches a kitchen on or off.

| Field | Rule |
| --- | --- |
| `is_active` | `true` or `false` |

**Success: 200**

```json
{
  "kitchen": {
    "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city",
    "owner_name": "Ayesha Khan", "owner_email": "ayesha@example.com", "plan": "free", "is_active": false, "orders_count": 38
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this kitchen. |

## Landing page

### 39. GET /public/dishes

**Access:** Public. Every dish that customers can order in the next seven days, from all kitchens that are switched on.

| Field | Rule |
| --- | --- |
| `place` | Optional. A city (`shahkot`) shows the kitchens that cook there, an area (`shahkot/chak-82-rb`) those that deliver to it |

- A dish appears once, with its first day that is still open and has portions left. If it is sold out on every day, `portions_left` is 0.
- `popularity` is the dish's place by portions ordered in the last 28 days, or null. The number of orders is never sent.
- `photo` is a name from `shared/photos.js`, or empty.
- `is_demo` is true for the fictional kitchens. The page then says that the prices are examples.
- A kitchen that is switched off, or that has used its 50 orders, is left out. The list holds at most 60 dishes.

- `kitchens` holds every open kitchen that has a place, whatever the filter is. The map needs them.

**Success: 200.**

```json
{
  "dishes": [
    {
      "dish_id": 5, "menu_item_id": 11, "dish_name": "Chicken biryani", "category": "rice", "description": "Served with raita.", "photo": "chicken-biryani",
      "price_paisa": 40000, "portions_left": 5, "date": "2026-12-29", "closes_at": "2026-12-28T21:00:00+05:00", "popularity": 1,
      "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10, "delivery_fee_paisa": 10000, "is_demo": false }
    }
  ],
  "kitchens": [{ "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "place": "shahkot/shahkot-city", "delivery_km": 10 }]
}
```

---

## Customer accounts

One table holds all accounts, and one login page serves everybody. An account that was made here starts as a customer, and nothing in the request can change that. The links in emails are 43 random characters. The database keeps only their fingerprint (SHA-256).

### 40. POST /auth/register

**Access:** Public. Makes a customer account. It does not log in.

| Field | Rule |
| --- | --- |
| `name` | Required name |
| `email` | Required email that can receive mail (D149) |
| `password` | Required password |
| `password_again` | The same password once more |

The answer is `ready` when the customer can log in at once. That is the normal case. With the setting `EMAIL_CONFIRMATION=true` (D163) the backend sends a link first, and the answer is `check_email`, or `email_failed` when the account was made but the email could not be sent.

**Success: 201**

```json
{ "result": "ready" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `EMAIL_TAKEN` | An account with this email already exists. Try logging in. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |
| 503 | `EMAIL_OFF` | New accounts cannot be made right now. This website cannot send emails yet. |

### 41. POST /auth/resend-verification

**Access:** Public. Sends a new link. The older link stops working.

| Field | Rule |
| --- | --- |
| `email` | Required email |

The answer is always the same, so nobody can find out who has an account. One address gets at most one email a minute.

**Success: 200**

```json
{ "result": "check_email" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 42. POST /auth/verify-email

**Access:** Public, for whoever has the link. It works once, for 24 hours.

| Field | Rule |
| --- | --- |
| `token` | The code from the link |

**Success: 200**

```json
{ "result": "verified" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 400 | `LINK_NOT_VALID` | This link is too old or was already used. Please ask for a new one. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 43. POST /auth/forgot-password

**Access:** Public. Sends a link to choose a new password.

| Field | Rule |
| --- | --- |
| `email` | Required email |

The answer is always the same, as in `resend-verification`.

**Success: 200**

```json
{ "result": "check_email" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 44. POST /auth/reset-password

**Access:** Public, for whoever has the link. It works once, for one hour.

| Field | Rule |
| --- | --- |
| `token` | The code from the link |
| `password` | Required password |
| `password_again` | The same password once more |

**Success: 200**, and every browser that was logged in to this account is logged out.

```json
{ "result": "changed" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 400 | `LINK_NOT_VALID` | This link is too old or was already used. Please ask for a new one. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 45. GET /auth/options

**Access:** Public. No request fields. Tells the login pages whether Google is set up, and whether emails are really sent (`sent`) or saved as files on this computer (`saved_as_files`).

**Success: 200**

```json
{ "google": false, "emails": "saved_as_files" }
```

Errors: common errors only.

### 46. GET /auth/google

**Access:** Public. The browser opens this address, not the JavaScript code. It leads to the login page of Google.

| Query | Rule |
| --- | --- |
| `to` | Optional page of the portal or of a menu, opened after the login. Anything else is ignored |

**Success: 302**, and sets a short cookie that belongs to this one attempt.

| Status | Code | Message |
| --- | --- | --- |
| 404 | `GOOGLE_OFF` | The login with Google is not set up on this website. |

### 47. GET /auth/google/callback

**Access:** Public. Google sends the browser back here.

| Query | Rule |
| --- | --- |
| `code` | From Google |
| `state` | Must match the cookie of this attempt |

The backend changes the code into a signed note at Google and checks its signature, sender, receiver, time, nonce and that Google has verified the email. The customer is then logged in and sent on. If anything is wrong, the browser goes to `/login?google=failed` or `/login?google=taken`. These two codes are used inside the backend only:

**Success: 302**

| Status | Code | Message |
| --- | --- | --- |
| 400 | `GOOGLE_FAILED` | The login with Google did not work. Please try again. |
| 409 | `EMAIL_TAKEN` | This email already belongs to another account. Log in with its password. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

---

## Customer portal

The backend always takes the customer from the login. No address accepts a customer id. Something that belongs to another customer gives the same 404 as something that does not exist.

### 48. GET /customer/home

**Access:** Customer. No request fields. Open orders, last orders, and dishes for the first page of the portal. `place` in the address filters the dishes, as in `GET /customer/dishes`.

**Success: 200**

```json
{
  "open_orders": [
    {
      "id": 6,
      "reference": "HK-7K2M9QXA",
      "status": "new",
      "payment_status": "unpaid",
      "delivery_date": "2027-01-02",
      "created_at": "2026-12-31T04:00:00.000Z",
      "total_paisa": 40000,
      "items": [ { "dish_name": "Chicken biryani", "quantity": 1 } ],
      "kitchen": { "name": "Ayesha's Kitchen" }
    }
  ],
  "last_orders": [
    {
      "id": 5,
      "reference": "HK-7K2M9QXA",
      "status": "cancelled",
      "payment_status": "unpaid",
      "delivery_date": "2027-01-02",
      "created_at": "2026-12-31T04:00:00.000Z",
      "total_paisa": 120000,
      "items": [ { "dish_name": "Chicken biryani", "quantity": 3 } ],
      "kitchen": { "name": "Ayesha's Kitchen" }
    }
  ],
  "next": [
    {
      "dish_id": 1,
      "dish_name": "Chicken biryani",
      "category": "rice",
      "description": "Served with raita.",
      "photo": "",
      "price_paisa": 40000,
      "popularity": 1,
      "kitchen": {
        "name": "Ayesha's Kitchen",
        "slug": "ayeshas-kitchen",
        "area": "Shahkot city",
        "place": "shahkot/shahkot-city",
        "delivery_km": 10,
        "delivery_fee_paisa": 0,
        "is_demo": false
      },
      "days": [
        {
          "menu_item_id": 3,
          "date": "2027-01-02",
          "closes_at": "2027-01-01T20:00:00+05:00",
          "portions_left": 19
        },
        {
          "menu_item_id": 4,
          "date": "2027-01-03",
          "closes_at": "2027-01-02T20:00:00+05:00",
          "portions_left": 20
        }
      ],
      "menu_item_id": 3,
      "date": "2027-01-02",
      "closes_at": "2027-01-01T20:00:00+05:00",
      "portions_left": 19
    }
  ],
  "popular": [
    {
      "dish_id": 1,
      "dish_name": "Chicken biryani",
      "category": "rice",
      "description": "Served with raita.",
      "photo": "",
      "price_paisa": 40000,
      "popularity": 1,
      "kitchen": {
        "name": "Ayesha's Kitchen",
        "slug": "ayeshas-kitchen",
        "area": "Shahkot city",
        "place": "shahkot/shahkot-city",
        "delivery_km": 10,
        "delivery_fee_paisa": 0,
        "is_demo": false
      },
      "days": [
        {
          "menu_item_id": 3,
          "date": "2027-01-02",
          "closes_at": "2027-01-01T20:00:00+05:00",
          "portions_left": 19
        },
        {
          "menu_item_id": 4,
          "date": "2027-01-03",
          "closes_at": "2027-01-02T20:00:00+05:00",
          "portions_left": 20
        }
      ],
      "menu_item_id": 3,
      "date": "2027-01-02",
      "closes_at": "2027-01-01T20:00:00+05:00",
      "portions_left": 19
    }
  ],
  "newest": [
    {
      "dish_id": 1,
      "dish_name": "Chicken biryani",
      "category": "rice",
      "description": "Served with raita.",
      "photo": "",
      "price_paisa": 40000,
      "popularity": 1,
      "kitchen": {
        "name": "Ayesha's Kitchen",
        "slug": "ayeshas-kitchen",
        "area": "Shahkot city",
        "place": "shahkot/shahkot-city",
        "delivery_km": 10,
        "delivery_fee_paisa": 0,
        "is_demo": false
      },
      "days": [
        {
          "menu_item_id": 3,
          "date": "2027-01-02",
          "closes_at": "2027-01-01T20:00:00+05:00",
          "portions_left": 19
        },
        {
          "menu_item_id": 4,
          "date": "2027-01-03",
          "closes_at": "2027-01-02T20:00:00+05:00",
          "portions_left": 20
        }
      ],
      "menu_item_id": 3,
      "date": "2027-01-02",
      "closes_at": "2027-01-01T20:00:00+05:00",
      "portions_left": 19
    }
  ],
  "categories": [ { "name": "rice", "dishes": 1 } ]
}
```

Errors: common errors only.

### 49. GET /customer/dishes

**Access:** Customer. Dishes that can be ordered in the next seven days, 12 on a page.

| Query | Rule |
| --- | --- |
| `search` | Optional, up to 80 characters. Looks in dish and kitchen names |
| `place` | Optional. A city (`shahkot`) shows the kitchens that cook there, an area (`shahkot/chak-82-rb`) those that deliver to it |
| `category` | Optional category |
| `date` | Optional date |
| `kitchen` | Optional, the `slug` of one kitchen. `kitchen` in the answer then describes it. Otherwise it is `null` |
| `sort` | `soonest` (normal), `popular`, `newest`, `cheapest` or `dearest`. Between equal dishes, the kitchen nearest to the chosen area comes first |
| `page` | Whole number from 1 |

**Success: 200**

```json
{
  "kitchen": null,
  "dishes": [
    {
      "dish_id": 1,
      "dish_name": "Chicken biryani",
      "category": "rice",
      "description": "Served with raita.",
      "photo": "",
      "price_paisa": 40000,
      "popularity": 1,
      "kitchen": {
        "name": "Ayesha's Kitchen",
        "slug": "ayeshas-kitchen",
        "area": "Shahkot city",
        "place": "shahkot/shahkot-city",
        "delivery_km": 10,
        "delivery_fee_paisa": 0,
        "is_demo": false
      },
      "days": [
        {
          "menu_item_id": 3,
          "date": "2027-01-02",
          "closes_at": "2027-01-01T20:00:00+05:00",
          "portions_left": 19
        },
        {
          "menu_item_id": 4,
          "date": "2027-01-03",
          "closes_at": "2027-01-02T20:00:00+05:00",
          "portions_left": 20
        }
      ],
      "menu_item_id": 3,
      "date": "2027-01-02",
      "closes_at": "2027-01-01T20:00:00+05:00",
      "portions_left": 19
    }
  ],
  "total": 1,
  "page": 1,
  "pages": 1
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this kitchen. |

### 73. GET /customer/kitchens

**Access:** Customer. Every kitchen that is switched on, 12 on a page. Those with dishes to order come first.

| Query | Rule |
| --- | --- |
| `search` | Optional, up to 80 characters. Looks in names and areas |
| `place` | Optional. A city (`shahkot`) shows the kitchens that cook there, an area (`shahkot/chak-82-rb`) those that deliver to it |
| `page` | Whole number from 1 |

**Success: 200.** `dishes` holds up to three of them, for the pictures.

```json
{
  "kitchens": [
    {
      "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10, "distance_km": 3, "delivery_fee_paisa": 0, "is_demo": false, "dish_count": 1,
      "dishes": [{ "dish_name": "Chicken biryani", "category": "rice", "photo": "" }]
    }
  ],
  "total": 1,
  "page": 1,
  "pages": 1
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 50. GET /customer/cart

**Access:** Customer. No request fields. Prices, portions and closing times are read fresh every time. `problem` is a sentence when a dish cannot be ordered any more. One group becomes one order.

**Success: 200**

```json
{
  "cart": {
    "groups": [
      {
        "kitchen": { "id": 1, "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "area": "Shahkot city", "place": "shahkot/shahkot-city", "delivery_km": 10 },
        "date": "2027-01-02",
        "closes_at": "2027-01-01T20:00:00+05:00",
        "items": [
          {
            "menu_item_id": 3,
            "dish_name": "Chicken biryani",
            "category": "rice",
            "photo": "",
            "price_paisa": 40000,
            "quantity": 3,
            "line_total_paisa": 120000,
            "portions_left": 20,
            "problem": null
          }
        ],
        "subtotal_paisa": 120000,
        "delivery_fee_paisa": 0,
        "total_paisa": 120000
      }
    ],
    "portions": 3,
    "total_paisa": 120000,
    "can_order": true
  }
}
```

Errors: common errors only.

### 51. POST /customer/cart

**Access:** Customer. Adds portions to what is already in the cart.

| Field | Rule |
| --- | --- |
| `menu_item_id` | Required id of a dish on a menu |
| `quantity` | Whole number, 1 to 100 |

**Success: 200**

The same answer as `GET /customer/cart`.

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this dish. |
| 409 | `CANNOT_ADD` | Only 5 portions left. |
| 409 | `CART_FULL` | A cart holds 30 dishes. Please order these first. |

### 52. PUT /customer/cart/:id

**Access:** Customer. The id is the `menu_item_id`.

| Field | Rule |
| --- | --- |
| `quantity` | Whole number, 1 to 100 |

**Success: 200**

The same answer as `GET /customer/cart`.

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this dish. |
| 409 | `CANNOT_ADD` | Only 5 portions left. |

### 53. DELETE /customer/cart/:id

**Access:** Customer. No request fields. Removes one dish. Removing it again is no mistake.

**Success: 200**

The same answer as `GET /customer/cart`.

Errors: common errors only.

### 54. DELETE /customer/cart

**Access:** Customer. No request fields. Empties the cart.

**Success: 200**

```json
{ "cart": { "groups": [], "portions": 0, "total_paisa": 0, "can_order": false } }
```

Errors: common errors only.

### 55. POST /customer/orders

**Access:** Customer. Orders everything in the cart: one order for each kitchen and day, all or none.

| Field | Rule |
| --- | --- |
| `customer_name` | Required name |
| `phone` | Required phone |
| `place` | Required. The id of an area in `shared/places.js`, such as `shahkot/chak-82-rb` |
| `address` | Required, 5 to 300 characters |
| `instructions` | Optional, up to 300 characters |
| `save_address` | Optional `true` or `false` |
| `seen_total_paisa` | The total that the customer saw. It is only compared, never used as a price |

The dishes and prices come from the database, not from the browser. Payment is in cash or as agreed with the kitchen, as before.

**Success: 201**

```json
{
  "orders": [
    {
      "id": 5,
      "reference": "HK-7K2M9QXA",
      "status": "new",
      "payment_status": "unpaid",
      "delivery_date": "2027-01-02",
      "created_at": "2026-12-31T04:00:00.000Z",
      "total_paisa": 120000,
      "items": [ { "dish_name": "Chicken biryani", "quantity": 3 } ],
      "kitchen": { "name": "Ayesha's Kitchen" }
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `CART_EMPTY` | Your cart is empty. |
| 409 | `CART_CHANGED` | A price in your cart has changed. Please check the new total. |
| 409 | `TOO_FAR` | Ayesha's Kitchen does not deliver to Chak 26 RB, Shahkot. |
| 409 | `SOLD_OUT` | Only 5 portions left. |
| 409 | `MONTH_LIMIT_REACHED` | This kitchen is not taking more orders this month. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 56. GET /customer/orders

**Access:** Customer. The newest first, 10 on a page.

| Query | Rule |
| --- | --- |
| `state` | Optional: `open` or `finished` |
| `before` | Optional number. Asks for the rows after a page: send `next_before` of the last answer |

**Success: 200**

```json
{
  "orders": [
    {
      "id": 5,
      "reference": "HK-7K2M9QXA",
      "status": "new",
      "payment_status": "unpaid",
      "delivery_date": "2027-01-02",
      "created_at": "2026-12-31T04:00:00.000Z",
      "total_paisa": 120000,
      "items": [ { "dish_name": "Chicken biryani", "quantity": 3 } ],
      "kitchen": { "name": "Ayesha's Kitchen" }
    }
  ],
  "next_before": null
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 57. GET /customer/orders/:reference

**Access:** Customer. No request fields. One own order with the time of every step.

**Success: 200**

```json
{
  "order": {
    "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "reference": "HK-7K2M9QXA", "status": "new", "payment_status": "unpaid", "delivery_date": "2027-01-02",
    "created_at": "2026-12-31T04:00:00.000Z",
    "items": [{ "dish_name": "Chicken biryani", "quantity": 3, "price_paisa": 40000, "line_total_paisa": 120000 }], "subtotal_paisa": 120000, "delivery_fee_paisa": 0,
    "total_paisa": 120000, "can_cancel": true,
    "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "", "menu_theme": "teal" }, "customer_name": "Hina Tariq", "phone": "+923015550000",
    "area": "Shahkot city", "address": "House 12, Street 4", "instructions": "Please ring twice.",
    "history": [{ "status": "new", "created_at": "2026-12-31T04:00:00.000Z" }], "delivery_status": null,
    "events": [{ "id": 13, "event": "new", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" }], "delivery": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this order. |

### 58. POST /customer/orders/:reference/cancel

**Access:** Customer. No request fields. Works only while the order is New.

**Success: 200**

```json
{
  "order": {
    "tracking_code": "9f2c4e7a1b8d3f60a5c2e714", "reference": "HK-7K2M9QXA", "status": "cancelled", "payment_status": "unpaid", "delivery_date": "2027-01-02",
    "created_at": "2026-12-31T04:00:00.000Z",
    "items": [{ "dish_name": "Chicken biryani", "quantity": 3, "price_paisa": 40000, "line_total_paisa": 120000 }], "subtotal_paisa": 120000, "delivery_fee_paisa": 0,
    "total_paisa": 120000, "can_cancel": false,
    "kitchen": { "name": "Ayesha's Kitchen", "slug": "ayeshas-kitchen", "phone": "", "menu_theme": "teal" }, "customer_name": "Hina Tariq", "phone": "+923015550000",
    "area": "Shahkot city", "address": "House 12, Street 4", "instructions": "Please ring twice.",
    "history": [{ "status": "new", "created_at": "2026-12-31T04:00:00.000Z" }, { "status": "cancelled", "created_at": "2026-12-31T04:00:00.000Z" }], "delivery_status": null,
    "events": [
      { "id": 13, "event": "new", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" },
      { "id": 14, "event": "cancelled", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" }
    ],
    "delivery": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this order. |
| 409 | `CANNOT_CANCEL` | The kitchen has already answered this order. Please call them to change it. |

### 59. GET /customer/profile

**Access:** Customer. No request fields.

**Success: 200**

```json
{
  "profile": {
    "name": "Hina Tariq",
    "email": "hina@example.com",
    "phone": "+923015550000",
    "picture_url": "",
    "created_at": "2026-12-31T04:00:00.000Z",
    "has_password": true,
    "has_google": false
  },
  "addresses": [ { "id": 1, "label": "Home", "place": "shahkot/shahkot-city", "address": "House 12, Street 4", "is_default": true } ]
}
```

Errors: common errors only.

### 60. PUT /customer/profile

**Access:** Customer. The email cannot be changed, because it proves who the customer is.

| Field | Rule |
| --- | --- |
| `name` | Required name |
| `phone` | Phone, or empty |

**Success: 200**

The same answer as `GET /customer/profile`.

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 61. POST /customer/addresses

**Access:** Customer. At most 10 addresses. The first one is used by default.

| Field | Rule |
| --- | --- |
| `label` | Required, 1 to 40 characters |
| `place` | Required. The id of an area in `shared/places.js`, such as `shahkot/chak-82-rb` |
| `address` | Required, 5 to 300 characters |
| `is_default` | Optional `true` or `false` |

**Success: 201**

The same answer as `GET /customer/profile`.

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `TOO_MANY_ADDRESSES` | You can save 10 addresses. Please remove one first. |

### 62. PUT /customer/addresses/:id

**Access:** Customer.

| Field | Rule |
| --- | --- |
| `label` | Required, 1 to 40 characters |
| `address` | Required, 5 to 300 characters |
| `is_default` | Optional `true` or `false` |

**Success: 200**

The same answer as `GET /customer/profile`.

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this address. |

### 63. DELETE /customer/addresses/:id

**Access:** Customer. No request fields. Old orders keep their address.

**Success: 200**

The same answer as `GET /customer/profile`.

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this address. |

### 64. PUT /customer/password

**Access:** Customer.

| Field | Rule |
| --- | --- |
| `old_password` | Required |
| `password` | Required password |
| `password_again` | The same password once more |

**Success: 200**, and every other browser is logged out.

```json
{ "result": "changed" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `NO_PASSWORD` | This account has no password yet. Ask for a link by email to choose one. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

---

## Notifications

A line for the bell. A customer hears about every step of an order, a kitchen about new and cancelled orders, and everybody about messages.

### 65. GET /notifications

**Access:** Customer, owner and admin. The newest first, 20 on a page.

| Query | Rule |
| --- | --- |
| `before` | Optional number. Asks for the rows after a page: send `next_before` of the last answer |

**Success: 200**

```json
{
  "notifications": [
    {
      "id": 2,
      "text": "Ayesha's Kitchen wrote to you about order HK-7K2M9QXA.",
      "order_id": null,
      "order_reference": null,
      "conversation_id": 1,
      "created_at": "2026-12-31T04:00:00.000Z",
      "is_read": false
    },
    {
      "id": 1,
      "text": "Your order HK-7K2M9QXA was sent to Ayesha's Kitchen.",
      "order_id": 5,
      "order_reference": "HK-7K2M9QXA",
      "conversation_id": null,
      "created_at": "2026-12-31T04:00:00.000Z",
      "is_read": false
    }
  ],
  "next_before": null
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 66. POST /notifications/read

**Access:** Customer, owner and admin. No request fields. Marks all as read.

**Success: 200**

```json
{ "result": "read" }
```

Errors: common errors only.

### 74. GET /notifications/counts

**Access:** Customer, owner and admin. The numbers in the menu, in one small answer. `cart` counts portions and is 0 for the staff.

**Success: 200**

```json
{ "notifications": 2, "messages": 1, "cart": 0 }
```

Errors: common errors only.

---

## Riders and deliveries

Every city has one rider. The steps, who may do them and what happens when something goes wrong are in [RIDERS.md](RIDERS.md). In the order of a customer (API 57) and of a kitchen (API 26), `delivery` is `null` until the order is ready. After that it holds `status`, `city`, `changed_at`, `rider` (`name` and `phone`, the phone only while the rider is on the way), `location` (`lat`, `lng`, `accuracy_m`, `located_at`, or `null`), and `pickup` and `dropoff`, the middle of the two areas.

### 75. GET /rider/me

**Access:** Rider. No request fields. `status` is `available`, `busy` (chosen, or a full bag), `offline` or `inactive`. The phone sends its place only while `shares_location` is true.

**Success: 200**

```json
{
  "rider": {
    "id": 6, "name": "Shahkot rider", "email": "rider.shahkot@homekitchen.test", "phone": "", "city": "shahkot", "city_name": "Shahkot", "status": "available",
    "state": "available", "is_active": true, "capacity": 3, "active_deliveries": 1, "shares_location": true, "located_at": "2026-12-31T04:00:00.000Z"
  }
}
```

Errors: common errors only.

### 76. PUT /rider/state

**Access:** Rider.

| Field | Rule |
| --- | --- |
| `state` | `available`, `busy` or `offline` |

**Success: 200** Going offline gives back what was not accepted yet. Going online hands out the orders that wait in the city.

```json
{
  "rider": {
    "id": 6, "name": "Shahkot rider", "email": "rider.shahkot@homekitchen.test", "phone": "", "city": "shahkot", "city_name": "Shahkot", "status": "available",
    "state": "available", "is_active": true, "capacity": 3, "active_deliveries": 0, "shares_location": false, "located_at": null
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `RIDER_OFF` | Your account is switched off. Please ask the admin. |

### 77. POST /rider/location

**Access:** Rider, while a delivery is accepted and not over. The WebSocket does the same. This way is used while it is not connected.

| Field | Rule |
| --- | --- |
| `lat`, `lng` | Required numbers |
| `accuracy_m` | Required, in meters |

**Success: 200**

```json
{
  "located_at": "2026-12-31T04:00:00.000Z"
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 409 | `NOT_TRACKED` | You have no delivery on the road, so your place is not needed. |

### 78. GET /rider/deliveries

**Access:** Rider. The newest change first, up to 100.

| Query | Rule |
| --- | --- |
| `state` | `requests` (orders of the city that nobody carries), `active`, `completed` or `cancelled`. If missing, `active` |

**Success: 200**

```json
{
  "deliveries": [
    {
      "reference": "HK-495BE5BA", "status": "accepted", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
      "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000, "payment_status": "unpaid",
      "rider_name": "Shahkot rider"
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 79. GET /rider/deliveries/:reference

**Access:** The rider who has the order, and the rider of the city while nobody has it. The street and the phone numbers are empty before the rider accepts and after the delivery is over.

**Success: 200**

```json
{
  "delivery": {
    "reference": "HK-495BE5BA", "status": "accepted", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
    "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city", "address": "", "phone": "" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000,
    "payment_status": "unpaid", "rider_name": "Shahkot rider",
    "customer": { "name": "Hina Tariq", "area": "Shahkot city", "address": "House 12, Street 4, Gulberg", "phone": "+923011234567", "instructions": "" },
    "has_account": false,
    "items": [{ "dish_name": "Chicken biryani", "quantity": 1 }],
    "location": { "lat": 31.571, "lng": 73.483, "accuracy_m": 12, "located_at": "2026-12-31T04:00:00.000Z" },
    "pickup": { "lat": 31.578, "lng": 73.477 },
    "dropoff": { "lat": 31.578, "lng": 73.477 }, "can_chat": true,
    "next": ["at_pickup", "pending"],
    "events": [
      { "id": 19, "event": "ready", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" },
      { "id": 22, "event": "rider_accepted", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" }
    ]
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this delivery. |

### 80. POST /rider/deliveries/:reference/status

**Access:** Rider. The same step twice changes nothing.

| Field | Rule |
| --- | --- |
| `status` | A step of `shared/delivery.js` that is allowed now. `pending` gives the order back |
| `reason` | Up to 300 characters. Required for `pending` and `failed` |

**Success: 200** `delivery` is `null` after the rider has given the order back.

```json
{
  "delivery": {
    "reference": "HK-495BE5BA", "status": "accepted", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
    "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city", "address": "", "phone": "" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000,
    "payment_status": "unpaid", "rider_name": "Shahkot rider",
    "customer": { "name": "Hina Tariq", "area": "Shahkot city", "address": "House 12, Street 4, Gulberg", "phone": "+923011234567", "instructions": "" },
    "has_account": false,
    "items": [{ "dish_name": "Chicken biryani", "quantity": 1 }], "location": null,
    "pickup": { "lat": 31.578, "lng": 73.477 },
    "dropoff": { "lat": 31.578, "lng": 73.477 }, "can_chat": true,
    "next": ["at_pickup", "pending"],
    "events": [
      { "id": 19, "event": "ready", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" },
      { "id": 22, "event": "rider_accepted", "reason": "", "created_at": "2026-12-31T04:00:00.000Z" }
    ]
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this delivery. |
| 409 | `STEP_NOT_ALLOWED` | This delivery is now: rider accepted. The next step can be: rider at the kitchen, waiting for a rider. |
| 409 | `RIDER_NOT_FREE` | You are offline. Go online first. Or: You can carry 3 at the same time. Finish one first. |
| 409 | `RIDER_OFF` | Your account is switched off. Please ask the admin. |

### 81. PUT /rider/password

**Access:** Rider. Logs out every other device.

| Field | Rule |
| --- | --- |
| `old_password` | Required |
| `password`, `password_again` | Required, the same, 8 to 72 bytes |

**Success: 200**

```json
{
  "result": "changed"
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 82. GET /admin/riders

**Access:** Admin. No request fields. `is_connected` says whether a page of the rider is open right now, `waiting` counts the orders of the city without a rider.

**Success: 200**

```json
{
  "riders": [
    {
      "id": 7, "name": "Faisalabad rider", "email": "rider.faisalabad@homekitchen.test", "phone": "", "city": "faisalabad", "city_name": "Faisalabad", "status": "offline",
      "state": "offline", "is_active": true, "capacity": 3, "active_deliveries": 0, "shares_location": false, "located_at": null, "is_connected": false, "waiting": 0,
      "delivered": 0
    },
    {
      "id": 8, "name": "Lahore rider", "email": "rider.lahore@homekitchen.test", "phone": "", "city": "lahore", "city_name": "Lahore", "status": "offline",
      "state": "offline", "is_active": true, "capacity": 3, "active_deliveries": 0, "shares_location": false, "located_at": null, "is_connected": false, "waiting": 0,
      "delivered": 0
    },
    {
      "id": 6, "name": "Shahkot rider", "email": "rider.shahkot@homekitchen.test", "phone": "", "city": "shahkot", "city_name": "Shahkot", "status": "available",
      "state": "available", "is_active": true, "capacity": 3, "active_deliveries": 1, "shares_location": true, "located_at": "2026-12-31T04:00:00.000Z",
      "is_connected": false, "waiting": 0, "delivered": 0
    }
  ]
}
```

Errors: common errors only.

### 83. PUT /admin/riders/:id

**Access:** Admin. There is no API for a new rider, because every city has exactly one (D167).

| Field | Rule |
| --- | --- |
| `name` | Required name |
| `phone` | Phone, or empty |
| `city` | The id of a city in `shared/places.js` |
| `swaps` | `true` changes places with the rider of that city. If missing, `false` |
| `state` | `available`, `busy` or `offline` |
| `capacity` | 1 to 10 deliveries at the same time |
| `is_active` | `true` or `false` |

**Success: 200**

```json
{
  "rider": {
    "id": 6, "name": "Bilal Ahmed", "email": "rider.shahkot@homekitchen.test", "phone": "+923001234567", "city": "shahkot", "city_name": "Shahkot", "status": "available",
    "state": "available", "is_active": true, "capacity": 3, "active_deliveries": 0, "shares_location": false, "located_at": null, "is_connected": false, "waiting": 1,
    "delivered": 0
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this rider. |
| 409 | `CITY_TAKEN` | Lahore rider is the rider of Lahore. Every city has one rider. |
| 409 | `RIDER_HAS_FOOD` | Bilal Ahmed still has a delivery. Finish it before the city changes. |

### 84. GET /admin/deliveries

**Access:** Admin. The newest change first, up to 100. Orders that a kitchen brought itself are not in it.

| Query | Rule |
| --- | --- |
| `state` | `waiting`, `running`, `problems` or `finished`. If missing, `running` |
| `city` | Optional id of a city |

**Success: 200**

```json
{
  "deliveries": [
    {
      "reference": "HK-495BE5BA", "status": "accepted", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
      "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000, "payment_status": "unpaid",
      "rider_name": "Shahkot rider"
    }
  ]
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 85. GET /admin/deliveries/:reference

**Access:** Admin. No request fields. `events` is the whole history with names and reasons.

**Success: 200**

```json
{
  "delivery": {
    "reference": "HK-495BE5BA", "status": "accepted", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
    "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city", "address": "", "phone": "" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000,
    "payment_status": "unpaid", "rider_name": "Shahkot rider",
    "customer": { "name": "Hina Tariq", "area": "Shahkot city", "address": "House 12, Street 4, Gulberg", "phone": "+923011234567", "instructions": "" },
    "has_account": false,
    "items": [{ "dish_name": "Chicken biryani", "quantity": 1 }],
    "location": { "lat": 31.571, "lng": 73.483, "accuracy_m": 12, "located_at": "2026-12-31T04:00:00.000Z" },
    "pickup": { "lat": 31.578, "lng": 73.477 },
    "dropoff": { "lat": 31.578, "lng": 73.477 },
    "rider": { "id": 6, "name": "Shahkot rider", "phone": "" }, "can_assign": true,
    "next": ["pending", "cancelled"],
    "events": [
      {
        "id": 21, "event": "rider_assigned", "reason": "", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": null, "actor_role": "system",
        "rider_name": "Shahkot rider"
      },
      {
        "id": 22, "event": "rider_accepted", "reason": "", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": "Shahkot rider", "actor_role": "rider",
        "rider_name": "Shahkot rider"
      }
    ]
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 404 | `NOT_FOUND` | We could not find this delivery. |

### 86. POST /admin/deliveries/:reference/assign

**Access:** Admin. Works until the food is picked up.

| Field | Rule |
| --- | --- |
| `rider_id` | Required |
| `reason` | Up to 300 characters. Required for a rider of another city |

**Success: 200**

```json
{
  "delivery": {
    "reference": "HK-495BE5BA", "status": "assigned", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
    "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city", "address": "", "phone": "" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000,
    "payment_status": "unpaid", "rider_name": "Shahkot rider",
    "customer": { "name": "Hina Tariq", "area": "Shahkot city", "address": "House 12, Street 4, Gulberg", "phone": "+923011234567", "instructions": "" },
    "has_account": false,
    "items": [{ "dish_name": "Chicken biryani", "quantity": 1 }], "location": null,
    "pickup": { "lat": 31.578, "lng": 73.477 },
    "dropoff": { "lat": 31.578, "lng": 73.477 },
    "rider": { "id": 6, "name": "Shahkot rider", "phone": "" }, "can_assign": true,
    "next": ["pending", "cancelled"],
    "events": [
      { "id": 20, "event": "rider_pending", "reason": "", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": null, "actor_role": "system", "rider_name": null },
      {
        "id": 21, "event": "rider_assigned", "reason": "", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": null, "actor_role": "system",
        "rider_name": "Shahkot rider"
      }
    ]
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this delivery. |
| 409 | `STEP_NOT_ALLOWED` | This delivery is now: rider accepted. The next step can be: rider at the kitchen, waiting for a rider. |
| 409 | `RIDER_NOT_FREE` | You are offline. Go online first. Or: You can carry 3 at the same time. Finish one first. |

### 87. POST /admin/deliveries/:reference/status

**Access:** Admin.

| Field | Rule |
| --- | --- |
| `status` | `pending`, `cancelled`, `delivered`, `failed`, `returning` or `returned`, when it is allowed now |
| `reason` | Required, up to 300 characters |

**Success: 200**

```json
{
  "delivery": {
    "reference": "HK-495BE5BA", "status": "pending", "city": "Shahkot", "changed_at": "2026-12-31T04:00:00.000Z", "delivery_date": "2027-01-04",
    "kitchen": { "name": "Zest Kitchen", "area": "Shahkot city", "address": "", "phone": "" }, "customer_area": "Shahkot city", "portions": 1, "total_paisa": 40000,
    "payment_status": "unpaid", "rider_name": null,
    "customer": { "name": "Hina Tariq", "area": "Shahkot city", "address": "House 12, Street 4, Gulberg", "phone": "+923011234567", "instructions": "" },
    "has_account": false,
    "items": [{ "dish_name": "Chicken biryani", "quantity": 1 }], "location": null,
    "pickup": { "lat": 31.578, "lng": 73.477 },
    "dropoff": { "lat": 31.578, "lng": 73.477 }, "rider": null, "can_assign": true,
    "next": ["cancelled"],
    "events": [
      {
        "id": 22, "event": "rider_accepted", "reason": "", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": "Shahkot rider", "actor_role": "rider",
        "rider_name": "Shahkot rider"
      },
      {
        "id": 23, "event": "rider_unavailable", "reason": "The rider is ill.", "created_at": "2026-12-31T04:00:00.000Z", "actor_name": "Admin", "actor_role": "admin",
        "rider_name": "Shahkot rider"
      }
    ]
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this delivery. |
| 409 | `STEP_NOT_ALLOWED` | This delivery is now: rider accepted. The next step can be: rider at the kitchen, waiting for a rider. |

---

## Messages

A **support** conversation is between one customer and the admin. A **kitchen** conversation is between a customer and a kitchen, before or without an order. An **order** conversation is between the customer and the kitchen of that order. A **customer_rider** and a **kitchen_rider** conversation belong to one order and one rider, and can be written in while the delivery runs. The backend decides which side somebody is on. Everybody else gets 404.

### 67. GET /conversations

**Access:** Customer, owner, rider and admin. The last active first, 30 on a page.

| Query | Rule |
| --- | --- |
| `before` | Optional number. Asks for the rows after a page: send `next_before` of the last answer |

`my_side` and `other_side` are `customer`, `staff` or `rider`. `unread` counts the messages of the other side that were not seen yet. `other_read_id` is the last message that the other side has read, and `other_got_id` the last one that arrived in its browser. `can_write` is false when the delivery is over.

**Success: 200**

```json
{
  "conversations": [
    {
      "id": 1, "kind": "order", "my_side": "customer",
      "contact": { "name": "Ayesha's Kitchen", "picture_url": "" }, "kitchen_slug": "ayeshas-kitchen",
      "order": { "id": 5, "reference": "HK-7K2M9QXA", "status": "new", "delivery_date": "2027-01-02" },
      "last_message": { "id": 2, "body": "Of course.", "side": "staff", "created_at": "2026-12-31T04:00:00.000Z" }, "other_read_id": 2, "unread": 1, "other_side": "staff",
      "can_write": true, "other_got_id": 2
    }
  ],
  "next_before": null
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |

### 68. POST /conversations

**Access:** Customer, and an owner or a rider for their orders. Opens the conversation, or finds the one that is already there.

| Field | Rule |
| --- | --- |
| `kind` | `support` or `kitchen` (customers only), `order`, `customer_rider` or `kitchen_rider` |
| `kitchen_slug` | Required for `kitchen` |
| `order_reference` | Required for the three kinds about an order |

**Success: 200**

```json
{
  "conversation": {
    "id": 1, "kind": "order", "my_side": "customer",
    "contact": { "name": "Ayesha's Kitchen", "picture_url": "" }, "kitchen_slug": "ayeshas-kitchen",
    "order": { "id": 5, "reference": "HK-7K2M9QXA", "status": "new", "delivery_date": "2027-01-02" }, "last_message": null, "other_read_id": 0, "other_side": "staff",
    "can_write": true, "other_got_id": 0
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 403 | `NOT_ALLOWED` | Your account cannot open this page. |
| 404 | `NOT_FOUND` | We could not find this order. Or: this kitchen. |
| 409 | `NO_ACCOUNT` | This customer ordered without an account. Please call them. |
| 409 | `NO_RIDER` | No rider has accepted this order yet. |

### 69. GET /conversations/:id/messages

**Access:** The two sides of the conversation. The newest first, 30 on a page.

| Query | Rule |
| --- | --- |
| `before` | Optional number. Asks for the rows after a page: send `next_before` of the last answer |

**Success: 200**

```json
{
  "conversation": {
    "id": 1, "kind": "order", "my_side": "customer",
    "contact": { "name": "Ayesha's Kitchen", "picture_url": "" }, "kitchen_slug": "ayeshas-kitchen",
    "order": { "id": 5, "reference": "HK-7K2M9QXA", "status": "new", "delivery_date": "2027-01-02" },
    "last_message": { "id": 2, "body": "Of course.", "side": "staff", "created_at": "2026-12-31T04:00:00.000Z" }, "other_read_id": 2, "other_side": "staff",
    "can_write": true, "other_got_id": 2
  },
  "messages": [
    { "id": 2, "conversation_id": 1, "side": "staff", "client_id": "contract-2", "body": "Of course.", "created_at": "2026-12-31T04:00:00.000Z" },
    { "id": 1, "conversation_id": 1, "side": "customer", "client_id": "contract-1", "body": "Could you make it less spicy?", "created_at": "2026-12-31T04:00:00.000Z" }
  ],
  "next_before": null
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this conversation. |

### 70. POST /conversations/:id/messages

**Access:** The two sides of the conversation. The WebSocket does the same. This way is used while it is not connected.

| Field | Rule |
| --- | --- |
| `body` | Required, up to 2000 characters. It is always shown as text, never as HTML |
| `client_id` | Required, 8 to 64 characters, made by the browser |

The same `client_id` twice gives the first message again, so a message is never saved twice.

**Success: 201**

```json
{
  "message": {
    "id": 1,
    "conversation_id": 1,
    "side": "customer",
    "client_id": "contract-1",
    "body": "Could you make it less spicy?",
    "created_at": "2026-12-31T04:00:00.000Z"
  }
}
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this conversation. |
| 409 | `ID_USED` | This message id was already used. |
| 409 | `CHAT_CLOSED` | This delivery is over, so nobody can write here any more. |
| 429 | `TOO_MANY_ATTEMPTS` | Too many attempts. Please wait and try again. |

### 71. POST /conversations/:id/read

**Access:** The two sides of the conversation.

| Field | Rule |
| --- | --- |
| `message_id` | The last message that was seen. A number that is too high or goes back changes nothing |

**Success: 200**

```json
{ "result": "read" }
```

| Status | Code | Message |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | Please check the marked fields. |
| 404 | `NOT_FOUND` | We could not find this conversation. |

---

## Live connection

`/api/live` is a WebSocket. It needs the login cookie and must come from a page of this website. Otherwise the answer is 401 or 403, and no connection is made. Every event is one JSON object with a `type`.

**The browser sends**

| Type | Other fields | What it does |
| --- | --- | --- |
| `message:send` | `conversation_id`, `body`, `client_id` | Saves the message, then answers `message:saved` |
| `message:read` | `conversation_id`, `message_id` | The same as API 71 |
| `message:got` | `conversation_id`, `message_id` | The message arrived in this browser |
| `location:share` | `lat`, `lng`, `accuracy_m` | The same as API 77, for riders |
| `typing:start`, `typing:stop` | `conversation_id` | Tells the other side. It is not saved |

**The browser receives**

| Type | Other fields | Who gets it |
| --- | --- | --- |
| `ready` | | The page that has just connected |
| `message:saved` | `client_id`, `message` | The page that sent it |
| `error` | `client_id`, `code`, `message` | The page that sent something wrong |
| `message:new` | `message` | All pages of both sides |
| `message:read` | `conversation_id`, `side`, `message_id` | All pages of both sides |
| `typing:start`, `typing:stop` | `conversation_id` | The other side |
| `message:delivered` | `conversation_id`, `message_id` | The other side |
| `delivery:changed` | `reference`, `status` | The rider of the order, a rider who has just lost it, and the admin |
| `rider:location` | `reference`, `order_id`, `location` | The customer and the kitchen of each running order of this rider, and the admin |
| `rider:changed` | `rider_id` | The rider and the admin |
| `order:new`, `order:status` | `order_id`, `reference`, and `status` and `payment_status` for a change | The kitchen. A change also goes to the customer |
| `notification:new` | `notification` | The person it is for |

| Status | Code | Message |
| --- | --- | --- |
| 400 | `UNKNOWN_EVENT` | This event is not known. |

- One user may send 60 events and 20 messages in 10 seconds, and may have 10 pages open.
- The connection is closed with 4401 when the login ends, and with 1008 when there is too much.
- Events are a quick hint. The pages always read the truth again from the APIs above, so a lost event does no harm.
