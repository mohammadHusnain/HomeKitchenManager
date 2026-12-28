# Stage 1 in simple words

## What was built

No website yet. This stage made the plan, like a recipe written before cooking.

| File | What it tells you |
| --- | --- |
| `docs/ARCHITECTURE.md` | The pages, the database tables and how the parts connect |
| `docs/API_CONTRACT.md` | What the frontend may ask, and what the backend must answer |
| `docs/DECISIONS.md` | Every choice that was open, and why it was made |
| `docs/ROADMAP.md` | What will be built in stages 2 to 7 |

## How it works

Think of a restaurant.

- The **frontend** is the menu and the table. The customer sees it.
- The **backend** is the kitchen. It does the work and checks the rules.
- The **database** is the notebook. It remembers everything.
- An **API** is the waiter. It carries a request to the kitchen and brings back an answer.

Inside the backend, a request always takes the same path: **route → service → database**.

1. The route receives the request and checks the form.
2. The service applies the business rules, such as "only 5 portions left".
3. The database files save or read the data.

## One example to remember

Chicken biryani sells at Rs 400.

| Part | Rs |
| --- | --- |
| Ingredients | 230 |
| Packaging | 20 |
| Other cost | 15 |
| **Cost** | **265** |
| **Profit** | **135** |

Margin is 135 ÷ 400 × 100 = 33.75%.

## Five likely viva questions

**1. Why did you plan before coding?**
The frontend is built before the backend. The API contract makes sure that they fit together.

**2. Why is money stored in paisa?**
Computers make small mistakes with decimal numbers. For example, 0.1 × 3 gives 0.30000000000000004. Whole numbers have no such mistake, so Rs 400 is saved as 40000 paisa.

**3. How do you stop two customers from buying the last portion?**
Checking the portions and saving the order happen in one transaction. The database lets only one order in at a time. The second one then sees that nothing is left.

**4. How do you keep one kitchen's data separate from another's?**
The backend finds the kitchen from the logged-in user. It never trusts a kitchen number sent by the page. If an owner asks for another kitchen's order, the answer is "not found".

**5. Why does an order save the price and the cost?**
Prices change. If the report used today's price, old reports would change too. A saved price keeps history correct.

## One small change to make yourself

Many cooks buy coriander by the bunch, but the list of units has no `bunch`. Add it.

1. Open `docs/ARCHITECTURE.md` and search for `'dozen', 'pack'`. Add `, 'bunch'` after `'pack'`.
2. Open `docs/API_CONTRACT.md` and search for `` `dozen`, `pack` ``. Add `` , `bunch` `` after `` `pack` ``.
3. Explain aloud why both files must change. (Hint: what happens if the page offers `bunch`, but the database refuses it?)
