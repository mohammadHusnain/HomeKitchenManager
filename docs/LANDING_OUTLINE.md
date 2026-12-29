# Landing page outline

Two visitors: a customer who wants to eat, and a home cook who wants to sell. The plan behind the page is in [REDESIGN.md](REDESIGN.md).

| Section | File in `pages/landing/` | Message | What it shows |
| --- | --- | --- | --- |
| 1. Hero | `Hero.jsx`, `OrderRail.jsx` | Sell what you cook | Huge type, bowls that move apart, and example order tickets on a rail |
| 2. Dish line | `DishLine.jsx` | This is on sale | Names of dishes, with bowls that roll between them |
| 3. Film | `ProductFilm.jsx` | You can cook. But what did you earn? | The film of 12 seconds |
| 4. Dishes | `Catalog.jsx` | On the menu this week | Ten dishes and a button for all of them, by category, with details and an order button |
| 5. Most ordered | `MostOrdered.jsx` | Ordered most in the last four weeks | The first three by portions really ordered, standing on steps |
| 6. Profit | `CostDemo.jsx`, `CostPile.jsx` | Change a price and see the profit move | The working calculator and a 3D stack |
| 7. One week | `WeekStory.jsx` | Plan, share, cook, count | Four steps, with example data |
| 8. Plans | `Plans.jsx` | Free is enough to start | The limits from `shared/plans.js` |
| 9. Questions | `ShortQuestions.jsx` | Honest answers | Rows that open |
| 10. Ending | `Closing.jsx` | Start with the dish you sell most | One button on black, and a lid that slides off the pan |

Sections 2, 4 and 5 use one request (`lib/useForSale.js`). Section 4 has a loading, an empty and an error state. Sections 2 and 5 stay away when there is nothing to show.
