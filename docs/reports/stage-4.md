# Stage 4 report: all pages

## What was missing at the start

Four public pages existed. These 14 were missing. Every page now has a loading state (grey shapes), an error state ("Try again", or "Not found") and the states listed here.

| Page | File in `frontend/src/pages` | New parts | Its own states |
| --- | --- | --- | --- |
| Sign up | `Signup.jsx` | PasswordInput | Email already used |
| Login | `Login.jsx` | | Wrong login, sent here from a protected page |
| Kitchen menu | `customer/KitchenMenu.jsx`, `OrderForm.jsx` | TotalRows | Closed day, empty day, sold out, monthly limit, unknown or switched-off kitchen, someone else took the last portion |
| Track order | `customer/TrackOrder.jsx` | ShareLink | Every status, unknown code, cancel refused |
| Dashboard | `owner/Dashboard.jsx` | | First steps for a new kitchen, nothing to answer, nothing delivered |
| Orders | `owner/Orders.jsx`, `OrderDrawer.jsx` | | No orders, nothing matches the filter |
| Weekly menu | `owner/WeeklyMenu.jsx`, `MenuForms.jsx` | WeekSwitch | Past day, closed day, sold out, copy result with skipped dishes, no dishes to add |
| Dishes | `owner/Dishes.jsx` | | No dishes, loss, Free plan full |
| Dish editor | `owner/DishEditor.jsx`, `DishForm.jsx`, `RecipeRows.jsx`, `CostPanel.jsx` | UnsavedGuard | No ingredients yet, loss, unsaved work |
| Ingredients | `owner/Ingredients.jsx`, `IngredientForm.jsx` | | No ingredients, name used twice, unit in use |
| Profit report | `owner/Reports.jsx`, `ProfitChart.jsx` | | No delivered orders, CSV only on Pro, print layout |
| Settings and plan | `owner/Settings.jsx`, `PlanCard.jsx` | | Free, Pro, unsaved changes |
| Admin overview | `admin/Overview.jsx` | | No messages |
| Admin kitchens | `admin/Kitchens.jsx` | | Nothing matches the search, confirmation |

Also new: `lib/queries.js` (all loading and refreshing), `QueryView` (loading, error, ready), `RequireRole` (route protection), and every form rule in `shared/schemas.js`.

## Sample data to remove in Stage 5

| Place | Used by |
| --- | --- |
| `frontend/src/fixtures/data.js` | `fixtures/api.js` |
| `frontend/src/fixtures/api.js` | One line in `lib/api.js` |
| `VITE_USE_FIXTURES` | `lib/api.js`, `App.jsx`, `vite.config.js` |
| "Sample data" label | `App.jsx`, `styles/index.css` |
| `E2E_SAMPLE` | `playwright.config.js` |
| `sample-mode` | `tests/e2e/helpers.js` |

## Problems found and fixed

| Problem | Fix |
| --- | --- |
| On a phone, the week's profit covered the sales figure | Profit has its own row |
| The profit chart collapsed on a phone | Names now stand above their bars |
| A dish name broke into single letters in the narrow color preview | The portion buttons move to their own line |
| Long dish names were cut in the seven narrow days | The whole dish is now the button, so the name gets the full width |
| Settings promised that customers can call, but the menu had no number | A call link was added |
| The sidebar was outside every page landmark (axe) | It is now a header |

## Checks run

| Check | Result |
| --- | --- |
| Lint and unit tests (18) | Pass |
| Browser tests on sample data, computer and phone: 4 journeys, 15 pages, forms, protection, states | 56 pass |
| axe on all pages, open drawers and dialogs, 360 and 1280 px | 0 violations |
| No sideways scrolling at 360 px | Pass |
| Production build with `VITE_USE_FIXTURES=true` | Refused, as intended |
| Screenshots of all pages at 360 and 1280 px | Looked at, problems above fixed |

Not done here: real data, real permissions and real limits. They are Stage 5.
