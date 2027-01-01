# Test report

**Verdict: Ready with known issues.** No critical or high problem is open. What is not perfect and what was not tried is listed in sections 9 and 10.

The last run was on 30 December 2026 (riders, below). The run of section 1 was on 28 December 2026, on Windows 11 with Node 24.14.1. Status is Pass, Fail, Fixed (failed first, then repaired and passed) or Not run. "Evidence" names the file in `tests/`, or the script or command that was used.

## 1. The final run

| Command | Result |
| --- | --- |
| `npm run lint` | No errors |
| `npm test` | 478 pass, 0 fail |
| `npm run build` | Works, 4 public pages are written as ready HTML |
| `npm run test:e2e` (Chromium, 1280 and 360 px) | 213 pass, 1 fail, 2 skipped on purpose. The failure was repaired and its tests pass now, see R9 |
| `npm run test:browsers -- --project tablet --project edge-computer --project edge-phone` | 281 pass, 0 fail, 4 skipped on purpose. This was before D145 |
| `npm audit` | 0 known problems |
| Lighthouse, five pages, three runs, normal phone mode | In [PERFORMANCE.md](PERFORMANCE.md) |

Two tests are skipped where they make no sense: cards that lean toward the mouse on small screens, and the phone's bottom bar on computers.

In earlier runs some tests failed because of the tests themselves. One did not know uploaded photos. One counted a late request of the page before. Three long ones ran out of time while the computer was busy. The tests were corrected, only the needed test servers start now, and everything ran again.

After the change to coffee and cream (D145 to D148), lint, all 464 tests, the build and all Chromium browser tests ran again and passed. Those measure the contrast of the text on every page. Tablet and Edge were **not run again** after it.

### The website on the internet (D185 to D188, 1 January 2027)

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| U1 | `npm run lint` and `npm test` | No message; 644 pass, 0 fail | Pass | |
| U2 | On the public address: register, order, kitchen, rider, delivery, with three live connections | Every step works. The kitchen's page heard of the order after 0.1 s. Half of the requests took less than 0.12 s | Fixed: changes were refused at first, because Vercel names its own computer in a header | By script, `api/hosting` |
| U3 | The computer sleeps, also by itself after its time | Order, login and photo are still there. The waking visit took 4.7 s | Pass | By script, `api/hosting` |
| U4 | Write until the computer stops by itself | The last saved row was there afterwards (36 quick writes, one try) | Pass | By script |
| U5 | Go to the backend's computer directly, without the key or with a wrong one | 403 | Pass | By script, `api/hosting` |
| U6 | Guess a password 13 times with made-up addresses | Refused from the 11th time | Pass | By script |
| U7 | Open `/.env`, the database and the code on the website | 404 | Pass | By script |
| U8 | A whole month on the free plan | | **Not run** | It needs a month |
| U9 | The rider login (D188) on the public address, at 1280 and 360 px | The footer and `/rider` lead to it, and Rider is chosen. Logging in with it was tried only on the local test server | Pass | By script, `riders.spec.js` |
| U10 | After D188: `npm run lint`, `npm test` and all Chromium browser tests, one size after the other | Lint clean, 644 pass. Browser tests: 117 pass, 1 failed and 1 skipped on purpose on each size | Fixed: one failure was a mistake in a test, which opened the wrong week from Friday to Sunday. It passes now on both sizes. The other, J2 by keyboard on the phone size, lost one key press and then passed 6 of 6 times | `attacks.spec.js`, `keyboard.spec.js` |

The trial customer, order and photo were removed from the public website afterwards.

### Riders, deliveries and smaller pages (D167 to D184, 30 December 2026)

| Command | Result |
| --- | --- |
| `npm run lint` | No errors |
| `npm test` | 637 pass, 0 fail |
| `npm run build` | Works |
| `npm run test:e2e` (Chromium, 1280 and 360 px) | 228 pass, 2 skipped on purpose. One test failed on both sizes and stopped the one after it. It showed that the admin's list of finished deliveries contained orders that a kitchen had brought itself. After that repair all 14 rider tests passed on both sizes. The other browser tests were **not run again** after it, because it changed only that list |
| Tablet and Edge | **Not run** after these changes |

Two more mistakes were found by these tests and repaired: the kitchen could lose the newest place of the rider when an older answer arrived late (`unit/tracking`), and "Wednesday" was wider than its column (T16).

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| T1 | Upgrade a copy of the database in use, and a database from before the riders | Every old row is the same, no broken link, a copy of the file is saved first | Pass | By script on a copy, `api/upgrade` |
| T2 | Start the server twice; put a second rider into a city | Exactly three riders; the database refuses the fourth | Pass | `api/riders`, `e2e/riders` |
| T3 | From "ready" to the door, with rider, kitchen and customer on three screens | Every step shows on the other screens without loading the page, with its time and person | Pass | `api/riders`, `e2e/riders` |
| T4 | Every step that is not allowed, for the rider and the admin | 409, nothing is saved | Pass | `api/riders` |
| T5 | Change or delete a line of the history, directly in the database | Refused by the database | Pass | `api/riders` |
| T6 | Rider offline, busy, switched off or full; many orders ready at the same moment | The order waits with the reason. Nobody carries more than allowed | Pass | `api/riders` |
| T7 | The rider says no, or does not answer for 10 minutes | It waits, and this rider is not asked again | Pass | `api/riders`, `e2e/riders` |
| T8 | Give an order to a rider of another city | Only the admin, only with a reason. The old rider loses the addresses, the place and the conversation | Pass | `api/riders`, `e2e/riders` |
| T9 | Nobody opens the door | Failed with a reason, then a new try, or back to the kitchen | Pass | `api/riders`, `e2e/riders` |
| T10 | The kitchen cancels, or brings it itself | Before pickup, with a reason. After pickup it is refused | Pass | `api/riders`, `e2e/riders` |
| T11 | Accept twice at the same moment, press twice | Counts once, one line in the history | Pass | `api/riders` |
| T12 | Read a place, an address or a conversation as every other person | 404, and no live event reaches them. The public link shows only the step | Pass | `api/riders`, `api/permissions`, `api/live` |
| T13 | Send a place without a delivery, and after the delivery | Refused, and the last place is deleted | Pass | `api/riders` |
| T14 | The rider moves; the location is not allowed; no news for more than two minutes | The customer's map follows; the rider is told and can go on; the map says how old the place is | Pass, with **places given to the test browser**, not on a real ride | `e2e/riders`, `unit/tracking`, by hand |
| T15 | Messages between customer and rider, kitchen and rider | Separate, "Sent", "Delivered" and "Read" are true, closed at the end | Pass | `api/riders`, `e2e/riders` |
| T16 | Every page on both sizes after the smaller scale | Nothing runs out of its box, nothing scrolls sideways, contrast is right | Fixed: "Wednesday" did not fit beside the dishes at 200% zoom | `e2e/app`, `e2e/edges` |

### Real emails, places and more motion (D149 to D155)

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| Q1 | A typing mistake, a throwaway address, a Gmail name that cannot exist, a domain without a mail server | Refused beside the field, no account, no email | Pass | `api/places`, `e2e/places` |
| Q2 | Look up mail servers while the internet is away | The address passes, and the link still has to be opened | Pass | `api/places` |
| Q3 | Look up real domains by hand | At first every question failed, because Node.js found a wrong DNS server on this computer, and everything passed. Now a public one is asked then (D156). gmail.com, outlook.com and riphah.edu.pk pass; a made-up domain and example.com are refused | Fixed | By hand, `api/places` |
| Q4 | Choose a village: front page, portal, menu, kitchens | All show the kitchens that deliver there, the nearest first | Pass | `api/places`, `e2e/places` |
| Q5 | Order from too far away, as a customer and as a guest | 409 `TOO_FAR`. The cart stays | Pass | `api/places`, `e2e/journeys` |
| Q6 | Click a dot on the map; reload; register afterwards | The place is chosen and remembered | Pass | `e2e/places` |
| Q7 | Choose the place by keyboard only | Works | Pass | `e2e/keyboard` |
| Q8 | A kitchen from before this change | Takes orders, and only a filter leaves it out | Pass | `api/places` |
| Q9 | Are the villages in the right spot? | 33 villages come from the Punjab government's map of the tehsil. Chak 81 was compared with OpenStreetMap and fits. 13 more were moved a little onto their village there (29 December) | Close, not exact | [Places](CUSTOMER_PORTAL.md) |
| Q10 | The real map: click a village, the map service is not reachable, security rules | The place is chosen. Without the service a sentence says so and the two lists still work. Only pictures from OpenStreetMap are allowed | Pass | `e2e/places` |
| Q11 | The shorter film and the four steps of the week | 12 seconds. Each part fits on about one computer screen | Pass | `e2e/public` |

The full Chromium run of 29 December (206 tests) had one failure on each screen size: a test counted a map label that was still fading out. The test was corrected and then passed eight times. Tablet and Edge were **not run** after the real map and the shorter film.

The full Chromium run of 200 tests ended with 198 pass and 2 skipped on purpose. Two tests of the landing page first ran out of time while the computer was busy; they got more time and then passed. On a tablet and in Edge at phone size the tests of the public pages, the places and the portal ran again: 70 pass, 2 skipped. The other tests, and Edge at computer size, were **not run again** there.

### From registering to the login, and pictures that answer (D159 to D162)

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| R1 | Register as a customer | The login page opens by itself with the email filled in | Pass | `e2e/portal` |
| R2 | Register a kitchen, also by keyboard only | The login page opens by itself, the focus is on the message, and the password is enough to get in | Pass | `api/accounts`, `e2e/journeys`, `e2e/keyboard` |
| R3 | Ask for the dishes right after registering a kitchen, without a login | 401. Registering opens nothing | Pass | `api/accounts` |
| R4 | Fill the forms, correct an answer, log in with a wrong password | Bowls come and go, the shop opens, the lid falls shut and opens again | Pass | `e2e/accounts` |
| R5 | The same with reduced motion | Nothing moves, the pictures still answer | Pass | `e2e/accounts`, `e2e/edges` |
| R6 | Show all dishes on the front page | Ten first, then all, and the focus goes on to the first new one | Pass | `e2e/public` |
| R7 | Choose a village on the map | A line leads there from the nearest kitchen | Pass | `e2e/places` |
| R8 | Choose a city or type a price before the script of the page has loaded | Before, the choice was lost without a word (O8). Now the fields wait for the script | Fixed | `e2e/public` |
| R9 | Press one of the four steps of the week before the script or the dishes have loaded | Before, the press was lost, or the page took another step by itself. Now the pressed step stays | Fixed | by hand with a slow script and slow data, `e2e/public` |
| R10 | Register as a customer and log in at once, without any email (D163) | Works. Turning `EMAIL_CONFIRMATION` on later asks for the link again | Pass | `api/customer-accounts`, `e2e/portal` |

The last full Chromium run (216 tests) had 213 pass, 2 skipped on purpose and 1 failure, which showed the problem in R9. After that repair all tests of the public pages, the places, the account pictures and the edge cases ran again on both sizes: 91 pass, 1 skipped, 0 fail. The other browser tests were **not run again** after it, because it changed only that one section. Tablet and Edge were **not run** after D159 to D162.

After D163 all 478 unit and API tests pass, and the browser tests of the portal, the accounts, the four journeys and the keyboard pass on both sizes (50 of 50). The other browser tests were **not run again**.

### The customer portal of 28 December 2026

The portal changed the login, the orders and the database, so all automatic tests ran again afterwards. The results are in the table above. Sections 2, 5 and 6 describe scripts from **before** the portal, except where a row says otherwise. The same rights are now also tested automatically for all APIs and every kind of person (`api/permissions`).

**Accounts**

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| K1 | With `EMAIL_CONFIRMATION=true`: register, log in before the email was confirmed, open the link, log in | Refused first, then allowed. The link works once and for 24 hours. Off for now, see R10 | Pass | `api/customer-accounts` |
| K2 | Wrong email, short password, two different passwords, an email that is taken | A message beside the field | Pass | `api/customer-accounts`, `e2e/portal` |
| K3 | Send `role: admin` or "already confirmed" with the registration | Ignored | Pass | `api/customer-accounts` |
| K4 | Forgot the password | New password by link, for one hour. Every open login ends | Pass | the same |
| K5 | Log out, then use a copy of the cookie | 401. The live connection is closed too | Pass | `api/customer-accounts`, `api/live` |
| K6 | Login with Google: new, known and existing customer | One account for each person | Pass, **with a stand-in for Google** | `api/customer-accounts` |
| K7 | Google notes with a wrong signature, receiver, sender, time, nonce or state, or an unconfirmed email | All refused | Pass, with the stand-in | the same |
| K8 | Google with the email of an owner or the admin | Refused. The account is not opened | Pass, with the stand-in | the same |
| K9 | A real login at Google | | **Not run** | Section 9 |
| K10 | A real email that arrives in a mailbox | | **Not run** | Section 9 |

**Cart and orders**

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| L1 | Search, category, day, five ways to sort, pages | Only dishes that can be ordered, with today's price | Pass | `api/customer-orders`, `e2e/portal` |
| L2 | Cart on another device, after a new login, and another customer's cart | The same cart; never the other one | Pass | `api/customer-orders` |
| L3 | The owner hides a dish, sells out, or raises a price while it is in a cart | The cart says so. Nothing is ordered before the customer has seen the new total | Pass | the same |
| L4 | One cart with two kitchens and two days | One order each. If one is impossible, none is made | Pass | the same |
| L5 | A false price or total from the browser | Never used | Pass | the same |
| L6 | Pressing the button twice; two customers and the last portion | One order; one winner | Pass | the same |
| L7 | From the menu to "Delivered", with two browsers side by side | Every step shows at once on the customer's page, with its time | Pass | `e2e/portal` |
| L8 | Open or cancel an order of another customer | 404 | Pass | `api/customer-orders` |

**Messages**

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| M1 | Customer and cook, customer and admin, with two browsers | Messages, "is typing", "Sent" and "Read" arrive at once, without loading the page | Pass | `api/live`, `e2e/portal` |
| M2 | Load the page again | The whole history is there | Pass | the same |
| M3 | The same message twice, also on two ways | Saved and shown once | Pass | `api/live` |
| M4 | No live connection | The page says so, and messages go through the normal API | Pass | `e2e/portal` |
| M5 | Sending fails | The message stays, "Try again" sends it once | Pass | `e2e/portal` |
| M6 | Connect without a login, from another website, or to another address | 401, 403, 404 | Pass | `api/live` |
| M7 | Read or write in a conversation of other people, as every role | 404. No event reaches them | Pass | `api/live` |
| M8 | HTML in a message; more than 20 messages in 10 seconds; broken events | Shown as text; refused; answered with an error | Pass | `api/live` |

**Kitchens, photos and the bell of the cook**

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| N1 | Upload a photo, save the dish, see it as a customer | It is on the menu. Unused photos are deleted after a day | Pass | `api/marketplace`, `e2e/portal` |
| N2 | The list of kitchens, a search, and the menu of one | Only open kitchens, only its own dishes | Pass | the same |
| N3 | Ask a cook before an order, and get an answer | Both see it at once | Pass | the same |
| N4 | Orders of a guest and of a customer | The bell says "Hina Tariq ordered 1 × Chicken biryani." Other kitchens hear nothing | Pass | the same |
| N5 | Count the requests of 20 pages after a login | Two for the frame and those of the page, none twice | Pass | `e2e/requests` |

**Database**

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| U1 | Change a database from before the portal | Every row stays, a copy of the old file is kept | Pass | `api/upgrade` |
| U2 | An error in the middle of the change | The old database stays as it was | Pass | `api/upgrade` |
| U3 | 20,120 orders, 60,003 messages and 20,080 notifications | Middle answer at most 21 ms, slowest 41 ms | Pass | Script, see PERFORMANCE.md |

### What the redesign of 28 December 2026 repeated

The redesign changed every page. All automatic tests above ran again afterwards. Sections 2, 5 (as a script), 6 (rows with "Script" or "Command", except `npm audit`) and the numbers for a really slow connection come from **before** the redesign and were not repeated. The backend changed only in what is listed here:

| No. | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| N1 | `GET /api/public/dishes`: closed days, sold out dishes, switched off kitchens, full plans | Only dishes that can be shown honestly. No cost, profit or number of orders | Pass | `api/catalog`, `api/contract` |
| N2 | Names, prices and photos on the landing page are the ones of the backend | The same | Pass | `e2e/public` |
| N3 | Choose a category, open the details, order | The kitchen's menu opens with one portion chosen | Pass | `e2e/public` |
| N4 | The dishes do not load; there are none | A clear message each time, and "Try again" works | Pass | `e2e/public` |
| N5 | The film | Not downloaded at the start. Plays when it comes near, without sound, 12 seconds. With reduced motion it waits for a click | Pass | `e2e/public` |
| N6 | Scrolling through the whole landing page | Nothing jumps (less than 0.1) | Pass | `e2e/public` |
| N7 | Demo kitchens | The website says so beside their dishes and prices | Pass | `e2e/public` |

## 2. A clean copy

| No. | Steps | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| C1 | Copy the project without `node_modules` and `data`. Run `npm install`, `npm run build`, `npm run demo-data`, `npm start` | The website opens on port 3000 | It does. Installing took 15 seconds | Pass |
| C2 | Lint and all tests in the copy | All pass | One browser test failed: it waited for a button after the page had already repaired itself. The test was wrong, not the page | Fixed |
| C3 | `npm run dev` | Pages on 5180, requests reach the backend | They do, and another website is refused | Pass |
| C4 | Act out the five-minute demo of [VIVA.md](VIVA.md), step by step, with a script | Every step shows what the text says | It does. The new order appeared after 15 seconds | Pass |
| C5 | `git clone` into a new folder, then install, lint, build and `npm test` | Nothing is missing in Git | All 235 tests pass | Pass |

## 3. Functions

T1 to T12 come from the PRD. X1 to X12 are listed in [ROADMAP.md](ROADMAP.md).

| No. | Test | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| T1 | Cost of the biryani example | Rs 265 cost, Rs 135 profit, 33.75% | The same | Pass | `unit/costing`, `api/dishes` |
| T2 | Price for a 40% margin | Rs 450 | Rs 450 | Pass | `unit/costing`, `api/dishes` |
| T3 | Order 6 portions when 5 are left | Refused, with the number left | 409, "5 left" | Pass | `api/ordering` |
| T4 | Many orders for the last portion at once | Exactly one succeeds | One 201, all others 409. Also with two server programs | Pass | `api/ordering`, `api/server` |
| T5 | Order one minute before and exactly at closing time | Accepted; refused | 201 at 20:59, 409 at 21:00 | Pass | `api/ordering` |
| T6 | Change price, cost and name after an order | Old order and report stay the same | They do | Pass | `api/orders` |
| T7 | Use records of another kitchen | 404, nothing changes | 404 on every one, nothing changed | Pass | `api/permissions` |
| T8 | Move a delivered order back | Refused | 409 | Pass | `api/orders` |
| T9 | Cancel or reject an order | Portions come back | They do | Pass | `api/ordering`, `api/orders` |
| T10 | Report for a week | Only delivered orders | Only those | Pass | `api/orders` |
| T11 | The 10th and 11th dish on the Free plan | Saved; refused | 201; 403. Pro allows it | Pass | `api/dishes` |
| T12 | Private pages and requests without a login | Refused | Pages go to the login, requests get 401 | Pass | `api/permissions`, `e2e/app` |
| X1 | Wrong password; new owner | Refused; empty kitchen | The same | Pass | `api/accounts` |
| X2 | Change an ingredient price | Every dish that uses it changes | It does | Pass | `api/dishes` |
| X3 | Delete used and unused things | Hidden; deleted | The same. Old orders keep the name | Pass | `api/dishes` |
| X4 | A dish below its cost | Saved with a warning | The same | Pass | `api/dishes` |
| X5 | Copy last week | Copied, skipped dishes are named | The same | Pass | `api/menu` |
| X6 | Send a false price and total | Ignored | The backend's price is saved | Pass | `api/ordering` |
| X7 | Dishes of two days in one order | Refused | 409, nothing saved | Pass | `api/ordering` |
| X8 | Unknown code; cancel an accepted order | Clear message; refused | 404; 409 | Pass | `api/ordering` |
| X9 | Portions to cook | Only accepted and cooking | Only those | Pass | `api/orders` |
| X10 | 40 biryani in the week of 28 December 2026 | Rs 16,000, Rs 10,600, Rs 5,400, with days of January | The same | Pass | `api/orders`, `unit/costing` |
| X11 | The 50th and 51st order of a month; CSV on Free | Accepted; refused; refused | 201; 409; 403 | Pass | `api/plans-admin`, `api/orders` |
| X12 | Switch a kitchen off | Menu hidden, owner can log in | The same | Pass | `api/plans-admin`, `e2e/journeys` |

### The 23 pages

Each page was opened with real data at 1280, 768 and 360 px. Each has one main heading, no accessibility problem found by axe, no sideways scrolling and no words outside their box.

| No. | Page | Address | Other states | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| P1 | Landing | `/` | Loading failure and recovery, no dishes | Pass | `e2e/public` |
| P2 | How it works | `/how-it-works` | No data to load | Pass | `e2e/public` |
| P3 | Pricing | `/pricing` | No data to load | Pass | `e2e/public` |
| P4 | Contact | `/contact` | No data to load | Pass | `e2e/public` |
| P5 | Sign up | `/signup` | No data to load | Pass | `e2e/app` |
| P6 | Login | `/login` | No data to load | Pass | `e2e/app` |
| P7 | Kitchen menu | `/k/:slug` | Loading and "not found" were tried | Pass | `e2e/app`, `e2e/states` |
| P8 | Track order | `/track/:code` | "Not found" was tried | Pass | `e2e/app`, `e2e/edges` |
| P9 | Dashboard | `/app` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P10 | Ingredients | `/app/ingredients` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P11 | Dishes | `/app/dishes` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P12 | Dish editor | `/app/dishes/:id` | Failure and recovery, unsaved work | Pass | `e2e/app`, `e2e/states`, `e2e/edges` |
| P13 | Weekly menu | `/app/menu` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P14 | Orders | `/app/orders` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P15 | Profit report | `/app/reports` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P16 | Settings and plan | `/app/settings` | Failure and recovery, new kitchen | Pass | `e2e/app`, `e2e/states` |
| P17 | Admin overview | `/admin` | Failure and recovery | Pass | `e2e/app`, `e2e/states` |
| P18 | Admin kitchens | `/admin/kitchens` | Failure and recovery | Pass | `e2e/app`, `e2e/states` |
| P19 | Portal home | `/portal` | No orders yet, dishes of demo kitchens | Pass | `e2e/portal` |
| P20 | Portal menu | `/portal/menu` | Nothing found | Pass | `e2e/portal` |
| P21 | Portal orders, cart, checkout, one order | `/portal/orders` and below | Empty cart, changed price | Pass | `e2e/portal` |
| P22 | Messages, for three roles | `/portal/messages`, `/app/messages`, `/admin/support` | Connection lost, sending failed | Pass | `e2e/portal` |
| P23 | Portal profile | `/portal/profile` | Wrong password | Pass | `e2e/portal` |

### The four journeys

| No. | Journey | With a mouse | With the keyboard only | Evidence |
| --- | --- | --- | --- | --- |
| J1 | Owner sets up a kitchen | Pass | Pass | `e2e/journeys`, `e2e/keyboard` |
| J2 | Owner plans, answers and reads the report | Pass | Pass | the same |
| J3 | Customer orders, follows and cancels | Pass | Pass | the same |
| J4 | Admin switches a kitchen off and on | Pass | Pass | the same |

## 4. Edges

| No. | What was tried | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| E1 | Zero, negative, decimal, huge and wrong amounts | Refused beside the field | A quantity of 0.0000000001 was accepted and cost nothing. Now the smallest is 0.001 | Fixed | `api/attacks` |
| E2 | The highest allowed amounts, from the recipe to the report | Exact, and nothing overlaps | Numbers were right. In the dish list they ran into the price bar at 1024 and 1280 px | Fixed | `api/attacks`, `e2e/edges` |
| E3 | A name of 80 letters without a space | Fits on every page | On a phone, two pages became wider than the screen | Fixed | `e2e/edges` |
| E4 | Urdu names | Kept, shown from right to left | The same | Pass | `api/attacks`, `e2e/edges` |
| E5 | Pasted spaces, and a name of invisible characters | Cleaned; refused | Spaces were cleaned. Invisible characters were accepted as a name | Fixed | `api/attacks` |
| E6 | An order for Monday, placed on Sunday | Accepted until 21:00 | 201 at 20:59, 409 at 21:01 | Pass | `api/ordering` |
| E7 | A week across the new year | One week from Monday to Sunday | The same | Pass | `unit/dates`, `api/menu`, `api/orders` |
| E8 | Double click on "Place order" | One order | One order | Pass | `e2e/edges` |
| E9 | Pressing "Place order" again while the next page is still downloading | One order | **Six presses made six orders** | Fixed | `e2e/edges` |
| E10 | Back button after ordering | No second order | The menu is empty again | Pass | `e2e/edges` |
| E11 | Loading the page again while ordering | No order | No order | Pass | `e2e/edges` |
| E12 | Connection lost right after ordering | The private link is not lost | The address holds it, and "Load again" opens the order | Pass | `e2e/edges` |
| E13 | The server stops while a form is sent | Clear message, text is kept | The same, and sending again works | Pass | `e2e/edges` |
| E14 | Two tabs: delete a dish in one, save it in the other | Refused with a reason | It said "saved", but the dish never appeared | Fixed | `api/attacks`, `e2e/edges` |
| E15 | Logging out in one tab | The other tab is logged out too | The same | Pass | `e2e/edges` |
| E16 | The login ends while working | Login page, then back to the wanted page | The same | Pass | `e2e/edges`, `e2e/live` |
| E17 | The contact form is used before its script has arrived | Nothing is lost | **The message was not sent, and it was put into the address** | Fixed | `e2e/public` |
| E18 | 20,119 orders in the database | Still fast | Slowest answer 11 ms | Pass | Script, see PERFORMANCE.md |
| E19 | The owner raises a price while a customer is filling in the order | The customer is told | The order was saved with the new price, and nobody said so | Fixed | `e2e/edges` |

## 5. Every API, as four kinds of people

Each operation was called with correct values: by a visitor, by the owner of the records, by the owner of another kitchen, and by the admin. After the first three, the records of the first kitchen were compared with before. The answers also have the fields that the contract promises (`api/contract`).

"Own" means that the other owner only reached her own kitchen.

| No. | API | Visitor | Owner | Other owner | Admin | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | `POST /auth/signup` | 201 | 201 | 201 | 201 | Pass |
| A2 | `POST /auth/login` | 200 | 200 | 200 | 200 | Pass |
| A3 | `POST /auth/logout` | 401 | 200 | 200 | 200 | Pass |
| A4 | `GET /auth/me` | 401 | 200 | 200 | 200 | Pass |
| A5 | `GET /public/kitchens/:slug/menu` | 200 | 200 | 200 | 200 | Pass |
| A6 | `POST /public/kitchens/:slug/orders` | 201 | 201 | 201 | 201 | Pass |
| A7 | `GET /public/orders/:code` | 200 | 200 | 200 | 200 | Pass |
| A8 | `POST /public/orders/:code/cancel` | 200 | 200 | 200 | 200 | Pass |
| A9 | `POST /public/contact` | 201 | 201 | 201 | 201 | Pass |
| A10 | `GET /ingredients` | 401 | 200 | 200 own | 403 | Pass |
| A11 | `POST /ingredients` | 401 | 201 | 201 own | 403 | Pass |
| A12 | `PUT /ingredients/:id` | 401 | 200 | 404 | 403 | Pass |
| A13 | `DELETE /ingredients/:id` | 401 | 200 | 404 | 403 | Pass |
| A14 | `GET /dishes` | 401 | 200 | 200 own | 403 | Pass |
| A15 | `POST /dishes` | 401 | 201 | 201 own | 403 | Pass |
| A16 | `GET /dishes/:id` | 401 | 200 | 404 | 403 | Pass |
| A17 | `PUT /dishes/:id` | 401 | 200 | 404 | 403 | Pass |
| A18 | `DELETE /dishes/:id` | 401 | 200 | 404 | 403 | Pass |
| A19 | `GET /dishes/:id/suggested-price?margin=40` | 401 | 200 | 404 | 403 | Pass |
| A20 | `GET /menu` | 401 | 200 | 200 own | 403 | Pass |
| A21 | `POST /menu` | 401 | 201 | 404 | 403 | Pass |
| A22 | `PUT /menu/:id` | 401 | 200 | 404 | 403 | Pass |
| A23 | `DELETE /menu/:id` | 401 | 200 | 404 | 403 | Pass |
| A24 | `POST /menu/copy-last-week` | 401 | 200 | 409 own | 403 | Pass |
| A25 | `GET /orders` | 401 | 200 | 200 own | 403 | Pass |
| A26 | `GET /orders/:id` | 401 | 200 | 404 | 403 | Pass |
| A27 | `PATCH /orders/:id/status` | 401 | 200 | 404 | 403 | Pass |
| A28 | `PATCH /orders/:id/payment` | 401 | 200 | 404 | 403 | Pass |
| A29 | `GET /reports/dashboard` | 401 | 200 | 200 own | 403 | Pass |
| A30 | `GET /reports/weekly` | 401 | 200 | 200 own | 403 | Pass |
| A31 | `GET /reports/weekly.csv` | 401 | 403, with Pro 200 | 403 | 403 | Pass |
| A32 | `GET /kitchen` | 401 | 200 | 200 own | 403 | Pass |
| A33 | `PUT /kitchen` | 401 | 200 | 200 own | 403 | Pass |
| A34 | `POST /kitchen/demo-upgrade` | 401 | 200 | 200 own | 403 | Pass |
| A35 | `GET /admin/overview` | 401 | 403 | 403 | 200 | Pass |
| A36 | `GET /admin/messages` | 401 | 403 | 403 | 200 | Pass |
| A37 | `GET /admin/kitchens` | 401 | 403 | 403 | 200 | Pass |
| A38 | `PATCH /admin/kitchens/:id/active` | 401 | 403 | 403 | 200 | Pass |
| A39 | `GET /public/dishes` | 200 | 200 | 200 | 200 | Pass |

Notes: A17 and A15 were sent with an ingredient of the other owner's own kitchen. A24 answers 409 because the other kitchen has no last week to copy. Whoever knows a tracking code may follow and cancel that order (A7, A8), because guests have no account. A40 to A74 came with the customer portal and are tested in `api/permissions`, `api/customer-accounts`, `api/customer-orders`, `api/live` and `api/marketplace`.

## 6. Security

Only this project on this computer was attacked.

| No. | Risk | What was tried | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| S1 | Broken access control | Every API with an ID, as another owner | 404, nothing changed | Pass | Section 5, `api/permissions` |
| S2 | Raised permissions | `role`, `plan`, `kitchen_id` in sign up, settings and dishes | Ignored | Pass | `api/accounts`, `api/plans-admin`, `api/attacks` |
| S3 | Guessing passwords | Wrong passwords, one after another | Stops after 10 in 15 minutes | Pass | `api/limits` |
| S4 | Finding out who has an account | Login with a known and an unknown email | The same message, and the same time: 270 and 272 ms | Pass | `api/accounts`, script |
| S5 | Sessions | Changed, expired, foreign and missing tokens | 401 | Pass | `api/attacks`, `api/accounts` |
| S6 | Back button after logout | Owner page, log out, back | Nothing private is shown | Pass | `e2e/attacks` |
| S7 | SQL injection | SQL text in search, names, addresses and IDs | Treated as text | Pass | `api/attacks`, `api/permissions` |
| S8 | Scripts in texts (XSS) | `<script>` and `<img onerror>` in names, notes, addresses and messages, on every page that shows them | Shown as text, never ran | Pass | `e2e/attacks` |
| S9 | Requests from another website (CSRF) | A page on another address sends a form with my login | 403, nothing changed | Pass | `e2e/attacks`, `api/permissions` |
| S10 | Price tampering | Prices, totals and quantities in an order | The backend calculates everything itself | Pass | `api/ordering` |
| S11 | Guessing tracking codes | Wrong codes, one after another | 404, then stopped after 20 in 15 minutes | Pass | `api/limits` |
| S12 | Formulas in the CSV | A dish named `=1+1` | Written as text | Pass | `api/orders` |
| S13 | Data in answers | All answers, and what one customer can see | No password, no cost or profit for customers, no other customer | Pass | `api/attacks`, `api/ordering` |
| S14 | Errors | Broken, huge and unknown requests | Plain sentences. No path, no SQL, no stack | Pass | `api/accounts`, script |
| S15 | Logs | A real server program with orders and logins | No password, name, phone or street. An error is logged with the kind of address only, so no tracking code either (read in `middleware/errors.js`) | Pass | `api/server` |
| S16 | Built files | Search for secrets, paths, demo passwords and source maps | None | Pass | Search in `frontend/dist` |
| S17 | Git | Search of the whole history | No secret and no database | Pass | `git log -p` |
| S18 | Headers in production | Read them with `SITE_HTTPS=true` | Content Security Policy, HSTS, no framing, no sniffing; private answers are never stored | Pass | Script, `api/accounts` |
| S19 | Login cookie | Read its flags | HttpOnly, SameSite=Lax, 7 days, and Secure behind HTTPS | Pass | Script, `api/accounts` |
| S20 | Files outside the website | `../package.json`, `/data/kitchen.db`, `/.git/config` | Never delivered | Pass | Script |
| S21 | Packages | `npm audit`, and a search for unused ones | 0 problems, none unused | Pass | Command |
| S22 | File uploads | Until D136 the product had none. See S27 |  | Replaced by S27 |  |
| S27 | A harmful file as a photo | SVG with a script, a web page, an empty file, 3 MB and more, a photo of another kitchen, `../` in the name | All refused | Pass | `api/marketplace` |
| S28 | Conversations with a kitchen | Read one as another kitchen, another customer and the admin | 404 | Pass | `api/marketplace` |
| S23 | WebSocket from another website | Connect with my cookie and a foreign Origin | 403 | Pass | `api/live` |
| S24 | Using a login after its end | Log out with an open connection, then send | Closed, nothing saved | Pass | `api/live` |
| S25 | Guessing or flooding the new addresses | Registrations, emails, links, passwords, messages | Stopped after 10, 10, 20, 10 and 20 | Pass | `api/limits`, `api/live` |
| S26 | Being sent to another website after Google | `to=https://evil.example` and similar | Ignored, the portal opens | Pass | `api/customer-accounts` |

## 7. Access and devices

| No. | What | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| D1 | axe on every page, also with errors and empty pages | No problem found | Pass | All `e2e` files |
| D2 | Four journeys with the keyboard only | Work, and the focus is always visible | Pass | `e2e/keyboard` |
| D3 | 200% zoom, on 22 pages | Nothing is cut off or overlaps | Pass | `e2e/edges` |
| D4 | Reduced motion, on 15 pages | No animation runs | Pass | `e2e/edges` |
| D5 | Public pages without JavaScript | Can be read. The contact form is switched off | Pass | `e2e/public` |
| D6 | Chromium at 360, 768 and 1280 px | All browser tests pass | Pass | `npm run test:e2e`, project `tablet` |
| D7 | Microsoft Edge 159 at 360 and 1280 px | All browser tests pass | Pass | Projects `edge-phone`, `edge-computer` |
| D8 | Through the network address, as a phone would | Login works. "Copy link" selects the link instead, because browsers copy only on HTTPS or localhost | Pass | Script |
| D9 | Firefox at three sizes |  | **Not run** | Section 9 |
| D10 | WebKit (Safari) at three sizes |  | **Not run** | Section 9 |
| D11 | A real phone |  | **Not run** | Section 9 |
| D12 | A screen reader |  | **Not run** | Section 9 |

## 8. Problems found and repaired

For each high one, a failing test was written first.

| No. | Severity | Problem | Cause | Repair | Proof |
| --- | --- | --- | --- | --- | --- |
| B1 | High | On a slow phone, pressing "Place order" again placed the same order again | The button was free again after the answer, while the next page was still downloading | `useForm.js` stays busy until the next page is on the screen. This protects every form | E9 |
| B2 | High | On a slow connection the contact form lost the message and wrote name, email and message into the address | The page arrives as ready HTML. Before its script runs, the browser sends the form by itself | The fields are switched off until the script runs (`useIsReady.js`) | E17 |
| B3 | Medium | A deleted dish could be saved from another tab, and vanished | The backend did not look at `is_hidden` | 404 with a reason | E14 |
| B4 | Medium | Long names made phone pages wider than the screen | Words without spaces could not break inside a flexible row | They may break anywhere | E3 |
| B5 | Medium | High amounts ran into the price bar | The column was too narrow from 1024 px | The row changes later, and its column is wider | E2 |
| B6 | Low | A recipe quantity of almost nothing cost Rs 0 | The rule was only "above 0" | At least 0.001 | E1 |
| B7 | Low | A name of invisible characters was accepted | Only normal spaces were removed | One visible character is needed | E5 |
| B8 | Low | An empty day said "Closed", as if ordering were closed | Wording | "No dishes yet" | Looked at |
| B9 | Low | The minus of a negative margin looked different in the calculator | It did not use the shared function | It does now | `e2e/public` |
| B10 | Medium | A customer could pay more than the page had shown, without a word | The backend uses today's price, which is right, but the next page did not compare the two totals | The tracking page names both totals and says that the order can still be cancelled | E19 |

Found while testing the customer portal. All are repaired, and the tests ran again.

| No. | Severity | Problem | Repair | Proof |
| --- | --- | --- | --- | --- |
| B11 | Medium | The bar with bell and cart was outside every landmark, so a screen reader could jump past it | It is a named section now | axe in `e2e/portal` |
| B12 | Medium | On a phone, an open conversation squeezed the hidden page title into one pixel, and its words ran out | A separate heading for this case | `e2e/portal` |
| B13 | Low | The spoken names of the photo button and the cart button did not contain the words that are visible | The names begin with the visible words, and the label of the category stands beside the button | axe in `e2e/portal` |
| B14 | Low | The date and the portions ran out of a narrow dish card | They may go to the next line | `e2e/portal` |
| B15 | Low | The menu page jumped from the first heading level to the third | The dish names are on the second level there | axe in `e2e/portal` |
| B16 | Low | One API said "0 unread" where it had not counted | The field is only in the list, where it is counted | `api/contract` |
| B17 | Medium | On a phone, every dish showed a photo as wide as the screen. The first page needed 3.3 s and 509 KB | A small photo beside the text, and the data is asked for earlier | [PERFORMANCE.md](PERFORMANCE.md) |
| B18 | Medium | The owner's dashboard sent six requests, two of them the same. Every page after a login loaded whole lists only to count them. A click on an order loaded the list twice | One request for each page, one small one for the numbers, and refreshes that wait for each other | `e2e/requests` |
| B19 | Low | A message about a wrong photo covered the button "Save dish" on phones | It stands beside the photo now | `e2e/portal` |

## 9. Not run, and how you can do it

| What | Why not | How to do it |
| --- | --- | --- |
| Firefox and WebKit | Windows Smart App Control on this computer blocks the test versions of both, because they are not signed. This protection was left on. The code was read for features that these browsers lack, and none was found without a fallback. That is not a test | On a computer without Smart App Control: `npx playwright install`, then `npm run test:browsers`. Or install the normal Firefox, and go through the demo in VIVA.md. For Safari use an iPhone, as in the next row |
| A real email | It needs a mail account, and its password belongs to nobody but you. Until then every email is a file in `data/outbox`, and the tests read it there | Fill in the `SMTP` lines in `.env` as described in the README. Register with your own address and open the link |
| A real ride with a real phone | GPS needs an address with HTTPS, and this website runs on one computer. The tests give places to the browser | Put the website on a host with HTTPS. Log in as a rider on a phone, accept an order and walk around the block with the page open |
| A real login with Google | It needs a client ID from your Google account. The tests use a small stand-in that signs its answers in the same way | Fill in the `GOOGLE` lines in `.env`. Press "Continue with Google" |
| A real phone | None was available | Start the website. Find the computer's address with `ipconfig` (IPv4). With the phone in the same Wi-Fi, open `http://` + address + `:3000`. If it does not open, Windows Firewall has to allow Node.js in private networks. Place an order and look at every page |
| A screen reader | It needs a person who listens | Press Windows + Ctrl + Enter to start Narrator. Log in, add a dish and place an order without looking at the screen |
| Real users | Not part of the plan | Let a home cook try it, and write down where they stop |

## 10. Open issues

None of them is critical or high. O3 (a copied login) and O4 (a forgotten password) are solved by the customer portal.

| No. | Severity | Issue | Why it stays |
| --- | --- | --- | --- |
| O1 | Medium | On a really slow connection the private pages needed about 4.4 s, and the menu 3.8 s, before the redesign. The menu has photos now, so expect more | Halved in Stage 6. More needs a different architecture |
| O2 | Medium | The chart of the report keeps a slow phone busy for about 0.4 s | Recharts draws it in one piece. The numbers are visible before |
| O5 | Low | An unknown address shows "not found", but with status 200 | Only search engines notice |
| O6 | Low | The login page causes one 401 in the browser's console | It is the correct answer to "who is logged in?" (D88) |
| O7 | Low | The limits against guessing start again when the server restarts | They are kept in memory. Enough for one computer |
| O9 | Low | Live events reach only pages of the same running program | Enough for one computer. Pages read the truth from the API anyway (D128) |
| O11 | Medium | A phone that opens this computer over Wi-Fi (`http://192.168…`) cannot share its place | Browsers allow it only with HTTPS. The page says so, and every other step works |
| O12 | Low | The rider's place stops when the page is closed or the phone is locked | A website cannot work in the background. That needs an app |
| O13 | Low | The map shows the middle of an area, not the house, and there is no route | Kitchens and customers give an area and a written address. Routes need another service |
| O10 | Low | Registering says when an email is already taken | It helps honest people, and is limited to 10 tries an hour (D122) |

A real business would also need a paid host, its own backups, a privacy policy and real payments. The website on the internet is a demonstration, see [DEPLOYMENT.md](DEPLOYMENT.md).
