# Redesign plan

> **Changed on 28 December 2026 (D145, D146):** the colors are now coffee and cream with a little green, and the footer has only links. Color names below are the old ones. [DESIGN.md](../DESIGN.md) has the current ones.

The owner of the project asked for a complete new look on 28 December 2026: the landing page first, then every other page. The visual reference is https://bugbutton.vercel.app/. Where this plan and section 6 of `BLUEPRINT.md` disagree about looks or motion, this plan wins. Rules about data, money, security and honesty do not change.

## What the reference does well

| Pattern | What we take from it | What we do not copy |
| --- | --- | --- |
| DM Sans for everything, headlines up to 200 px, weight 500, tight letters | The font and the scale | The words |
| One bright dot ends a headline and sits in the logo | A turmeric dot, which is the knob on our pot lid | The mint color and the "b" |
| White space, thin lines, black text | The same calm frame around the food | The triangle grid |
| A 3D object that crosses the headline | Real plates of food that float in front of and behind the headline | The wire beam |
| A film as large as a poster, right under the hero | Our own 30-second film | Its scenes |
| A story that stays in place while you scroll, with steps 01 to 04 | One week: plan, share, cook, count | The circle diagram |
| A colored price panel, plain questions, a black ending, a drawn footer | The rhythm of calm and loud sections | The green landscape |

It has quotes from people. We have no real customers, so we show none.

## Identity

- **Name:** stays Home Kitchen Manager.
- **Logo:** a cooking pot whose lid is the roof of a house. The knob is a turmeric dot.
- **Colors:** aubergine is the primary color. Turmeric and coriander are the two secondary colors. Black text on white.
- **Type:** DM Sans, 400 to 600. It is free under the SIL Open Font License.

## Data: what must change behind the pages

The product sells dishes through each kitchen's weekly menu. There is no shopping cart across kitchens, because every kitchen cooks and delivers its own orders. The landing page therefore gets real dishes and sends the customer into the real order.

1. `dishes.photo`: the name of one photo from our library, or empty. The owner picks it in the dish form. The same photo appears on the landing page, the public menu, the order form, the dish list and the weekly menu.
2. `kitchens.is_demo`: marks the fictional kitchens, so the website can say so next to their dishes and prices.
3. `GET /api/public/dishes`: every dish that can be ordered in the next seven days, with today's price, portions left, the next open day, its kitchen and its rank by portions really ordered. No costs, profits or order counts.
4. The demo kitchens grow to 20 dishes. Their prices are examples and are labeled as such. A real kitchen's prices are whatever its owner saved.

## Landing page, section by section

| # | Section | Content | Look and motion |
| --- | --- | --- | --- |
| 1 | Hero | "Sell what you cook." One sentence, two actions | Huge type. Plates in three depths turn with the mouse and drift apart on scroll |
| 2 | Cooking this week | Names of dishes from the backend | One slow line that stops on hover |
| 3 | Film | 30 seconds, no sound | A 16:9 poster that grows as it enters. It downloads only when it is near |
| 4 | Order this week | All dishes from the backend, with category filters | Photo cards that tilt. Loading, empty and error states |
| 5 | Most ordered | The top three by portions ordered | Three wide photos in different sizes on aubergine |
| 6 | Profit | The working calculator | The price bar as a 3D stack |
| 7 | One week | Plan, share, cook, count | Stays in place while the steps change, with a progress line |
| 8 | Plans | Free and Pro from `shared/plans.js` | A turmeric panel |
| 9 | Questions | Five short answers | Plain rows |
| 10 | Ending and footer | One action | Black, then the name very large |

Left out on purpose: customer quotes (there are none) and special offers (the product has no discounts).

## Motion rules

- Only `transform`, `opacity` and `clip-path` move. Scrolling is always the browser's own.
- Scroll effects use CSS scroll timelines. A browser without them shows the finished state.
- 3D tilt follows a mouse only, never a finger.
- With reduced motion, everything stands still, the film waits for a click and nothing is hidden.

## Order of work

1. Landing page: identity, photos, backend data, film, sections, checks.
2. Portal pages one by one: public pages, login and sign up, customer menu and tracking, dashboard, orders, weekly menu, dishes, ingredients, reports, settings, admin.
3. Complete tests, then `DESIGN.md`, `API_CONTRACT.md`, `DECISIONS.md` and `IMAGE_CREDITS.md` are brought up to date.
