# Decisions

Every choice that the PRD or the blueprint left open, with its reason. If a later stage changes one, edit the row here first.

"PRD" means [PRD.md](PRD.md). "Blueprint" means [BLUEPRINT.md](BLUEPRINT.md).

## 1. Project setup

| No. | Decision | Reason |
| --- | --- | --- |
| D1 | The two main folders are `frontend/` and `backend/`, not the blueprint's `client/` and `server/`. | The project owner asked for these names. Wherever the blueprint says `client/`, read `frontend/`; wherever it says `server/`, read `backend/`. |
| D2 | The database driver is Node's built-in `node:sqlite`. Only `backend/src/db/connection.js` may import it. | It was tested on the installed Node 24.14.1 and works. It needs no compiler on Windows. Node still prints an "experimental" warning for it, so if it ever breaks, `better-sqlite3` can replace it by changing one file. |
| D3 | The project needs Node 24 or newer. | Everything was checked on Node 24.14.1. React Router 8 alone needs Node 22.22 or newer. |
| D4 | `shared/` is a plain folder, not an npm package. | One package less to explain. |
| D5 | The React Router package is `react-router`. | The older `react-router-dom` name is no longer needed. |
| D6 | These helper packages are added to the approved list: `@vitejs/plugin-react`, `@tailwindcss/vite`, `@axe-core/playwright`, and ESLint's own config packages. | The approved packages cannot run in this project without them. They are used only while developing. |
| D7 | A health check, `GET /api/health`, exists beside the 38 PRD operations. | Blueprint Prompt 2, Step 1 asks for it. It returns no data about users. |
| D8 | On first run the backend creates `data/secrets.json` (login secret) and `data/demo-credentials.txt` (admin and demo passwords). Git ignores `data/`. | PRD and blueprint: secrets are generated, never written in code. |
| D9 | The admin's email is `admin@homekitchen.test`. | `.test` addresses can never belong to a real person. |

## 2. The five additions to the PRD

These come from blueprint section 4, not from the PRD.

| No. | Addition | Decision |
| --- | --- | --- |
| D10 | Color picker | `kitchens.menu_theme` holds one of six names: `aubergine`, `coriander`, `indigo`, `brick`, `teal`, `charcoal`. The default is `aubergine`. |
| D11 | Live updates | Orders and Track order refresh every 15 seconds while the page is visible. Since D127 this is only the way for guests, and for everybody while the live connection is lost. |
| D12 | Photographs | Two or three licensed food photographs, on public pages only. Since D136, owners can upload photos of their dishes. |
| D13 | Product film | A silent recording of the real website, made in Stage 6. |
| D14 | Cursor trail | One landing page section, only on computers with a mouse. |

## 3. Money and costing

| No. | Decision | Reason |
| --- | --- | --- |
| D15 | Money is a whole number of paisa everywhere: database, API and code. Names end in `_paisa`. Only the `Money` component turns it into rupees. | Whole numbers never drift. One name means one thing. |
| D16 | The API uses the same field names as the database, such as `price_paisa`. | The student learns one name, not two. |
| D17 | Rounding happens in two places only. Each recipe line is rounded to a whole paisa, then the batch cost divided by portions is rounded to a whole paisa. | The parts of the price bar then always add up exactly to the selling price. |
| D18 | A recipe quantity allows up to 3 decimal places. The code multiplies in thousandths. | 1 gram of a kilogram is enough detail, and it avoids decimal errors. |
| D19 | A suggested price that is already a multiple of Rs 10 stays the same. | Blueprint. Rs 400 should not become Rs 410. |
| D20 | The target margin is a whole number from 1 to 90 percent. | At 100% the formula divides by zero. Whole numbers keep D19 exact. |
| D21 | A dish price must be above zero. Packaging, other cost, delivery fee and ingredient prices may be zero. The largest amount is Rs 1,000,000. | Margin divides by the price. Some ingredients are free, such as home-grown mint. |
| D22 | A dish is a loss only when its price is below its cost. Equal means zero profit, not a loss. | PRD rule 8 says "below its cost". |
| D23 | A dish needs at least one recipe row. | Without ingredients, the profit would look far too high. |
| D24 | Costs are calculated when they are read, not stored on the dish. | F2: a new ingredient price must change every dish that uses it. Nothing can go out of date. |
| D25 | In reports, the price bar has two parts: cost and profit. | An order saves one `saved_cost` number, as the PRD defines, so the ingredient and packaging split is not known for old orders. |

## 4. Dates, menu and ordering

| No. | Decision | Reason |
| --- | --- | --- |
| D26 | The public menu shows seven days starting from today, not Monday to Sunday. | Orders for a day close the evening before. On a Sunday, a Monday to Sunday page would have nothing left to order, and Monday's food could never be ordered. The owner's own menu page and the reports still use Monday to Sunday. |
| D27 | Today is shown on the public menu but is always closed. | Its closing time was yesterday (rule 2). Showing it stops customers wondering where it went. |
| D28 | An order that arrives exactly at the closing time is refused. | "Closes at 9:00 pm" means 9:00 pm is too late. |
| D29 | Pakistan time is always UTC+5. `delivery_date` is a Pakistan date. `created_at` is stored in UTC. | Pakistan does not change its clocks. |
| D30 | An API that takes a week accepts any date and uses the Monday of that week. | A wrong day cannot cause an error. |
| D31 | Checking and saving an order is one database transaction, started with `BEGIN IMMEDIATE`. | Two people cannot buy the last portion. This was tested: SQLite refuses the second writer until the first is done. |
| D32 | Portions left are calculated from the orders, never stored. | Rejecting or cancelling returns the portions automatically (rule 1). |
| D33 | The backend looks up every price. The saved total is shown on the tracking page. | A price changed in the browser has no effect. |
| D34 | The owner cannot add or change menu dishes on past days. | Old records stay correct. |
| D35 | A menu dish that has any order cannot be removed. The owner can lower its limit to the number already ordered, or to 0 if all those orders were cancelled. | The order still points to it. Lowering the limit stops new orders. |
| D36 | A portion limit cannot go below the portions already ordered. | Portions left would become negative. |
| D37 | A dish appears at most once on a day. | Raise the limit instead of adding it twice. |
| D38 | "Copy last week" skips hidden dishes, dishes already on that day and days that have passed. It lists what it skipped. | Blueprint slice 3 says it must tell the owner. |
| D39 | A hidden dish disappears from the public menu at once. Orders already placed continue. | Hiding means "stop selling this". |
| D40 | Tracking codes are 24 letters and digits from `crypto.randomBytes(12)`, written in hex. | Longer than the 16 required, and with no capital letters to mix up. |
| D41 | The tracking page never shows the customer's phone or address. | Anyone with the link can open it. |

## 5. Orders and reports

| No. | Decision | Reason |
| --- | --- | --- |
| D42 | Statuses are saved in small letters: `new`, `accepted`, `cooking`, `ready`, `delivered`, `rejected`, `cancelled`. The allowed moves live in `shared/order-status.js`. | The page and the backend use the same list. |
| D43 | The owner rejects a New order and cancels an Accepted one. She cannot cancel a New order, and nothing can be cancelled once cooking starts. | This is the PRD's status diagram. |
| D44 | Paid or unpaid can be changed at any status. | A customer may pay in advance, or get money back after cancelling. |
| D45 | "Portions to cook" counts accepted and cooking orders. | New orders are not agreed yet. Ready and delivered ones are already cooked. |
| D46 | Without a day filter, the Orders page shows today and later. | Every New order is for tomorrow or later, so a page that opened on today only would hide the orders that need an answer. |
| D47 | A report groups by dish, not by name, and shows the newest saved name. | Renaming a dish must not split it into two rows. |
| D48 | "Best dish" is the dish with the highest profit this week. With no delivered orders, there is none. | The product is about profit, not only sales. |
| D49 | The CSV starts with a UTF-8 mark. A text cell that starts with `=`, `+`, `-` or `@` gets a `'` in front. | Excel then shows Urdu correctly and never runs a dish name as a formula. |

## 6. Accounts, plans and admin

| No. | Decision | Reason |
| --- | --- | --- |
| D50 | Sign up asks only for the PRD's four fields. A new kitchen starts with no phone or area, a Rs 0 delivery fee, a 21:00 closing time and the Free plan. | The PRD lists four fields. Settings has the rest. |
| D51 | The kitchen address (`slug`) is made from its name. If it is taken, `-2`, `-3` and so on is added. A name with no English letters becomes `kitchen`. | Links must be unique and easy to type. |
| D52 | The slug never changes, even when the kitchen is renamed. | Links already shared on WhatsApp must keep working. |
| D53 | Phone numbers are saved as `+923XXXXXXXXX`. Spaces and dashes are removed first. | One format to store and compare. |
| D54 | Active dishes are the ones that are not hidden. Moving from Pro to Free hides nothing, but no dish can be added until there are fewer than 10. | Nothing the owner made is lost. |
| D55 | Every order created in a calendar month counts toward the Free limit of 50, including cancelled ones. | Blueprint. Otherwise the limit could be avoided. |
| D56 | An owner whose kitchen is switched off can still log in and manage her records. Her menu is hidden and new orders are refused. Customers can still track old orders. | Blueprint. |
| D57 | A switched-off kitchen and an unknown address give the same "not available" answer. | The public does not need to know that an admin acted. |
| D58 | An ingredient or dish that was never used is really deleted. One that is in use is hidden. Hidden ones cannot be brought back in version 1. | PRD rule 7. The name can be used again, so adding it again is easy. |
| D59 | Two visible ingredients, or two visible dishes, in one kitchen cannot share a name. | Two rows called "Chicken" would make costs confusing. |
| D60 | An ingredient's unit cannot change while a recipe uses it. | "2" would silently change from 2 kg to 2 grams. |
| D61 | An admin has no kitchen, so owner APIs refuse the admin, and admin APIs refuse owners. | Simple and safe. |

## 7. Security

| No. | Decision | Reason |
| --- | --- | --- |
| D62 | The login token holds only the user's id. Role and kitchen are read from the database on every request. | Blueprint. A change by the admin works at once. |
| D63 | Every request that changes data must carry an `Origin` header with the same host as the request itself. A missing or different one is refused with 403 `BAD_ORIGIN`. | Browsers always send it for these requests, and another website cannot fake it. It needs no setting, so it works on localhost, on a phone in the same network and on a hosted site. |
| D64 | Another kitchen's record gives 404, the same as a record that does not exist. | Blueprint. The owner cannot tell that it exists. |
| D65 | Limits per internet address: 10 failed logins, 20 orders and 20 wrong tracking codes in 15 minutes; 10 sign ups and 5 contact messages in an hour. | PRD: limit repeated attempts. |
| D66 | Only wrong tracking codes are counted, not every visit. | The tracking page refreshes 60 times in 15 minutes by itself (D11). Counting those would block honest customers. |
| D67 | Unknown fields in a request, such as `role`, `plan` or `kitchen_id`, are ignored. | Nobody can give themselves more rights. |
| D68 | Replaced by D119. Logging out only removed the cookie, and a copied one worked until its 7 days ended. | |

## 7b. Decisions made while building

| Number | Decision | Reason |
| --- | --- | --- |
| D69 | Vite uses port 5180, not its usual 5173. | 5173 is often taken by another project. A fixed, less common port keeps the proxy and the tests predictable. |
| D70 | Extra development packages: `@eslint/js`, `eslint-plugin-react-hooks`, `globals` and `concurrently`. | ESLint 10 needs the first three to check React code. `concurrently` starts the frontend and the backend with one command on every system. None of them reaches the user. |
| D71 | Only three font files are stored: Bricolage Grotesque 700 and Source Sans 3 400 and 600, Latin letters only. Urdu uses the font of the device. | 51 KB in total (D97). An Urdu font would add several hundred KB for a site whose own words are English. |
| D72 | Loading blocks do not shimmer, and buttons show words such as "Saving..." instead of a spinner. | Blueprint section 6 allows no looping decoration. |
| D73 | The 21st checker's advice was followed once (a clear focus ring on number inputs). It reported nothing else. | Its finding was a real problem. |
| D74 | The four public pages are drawn to HTML files during the build (`prerender.jsx`). | Their text shows before any JavaScript has loaded, on a slow phone and in a search engine. React then takes over the same page. |
| D75 | The optional tiffin drawing was left out. | How it works already shows a real component beside each step. The drawing also needs a script inside its own file, which the security rules of the site would block. |
| D76 | The photographs come from the WordPress Photo Directory. | Every photo there is CC0. Unsplash and Pexels refuse automatic visits, and Hallmark's library has no South Asian home cooking. |
| D77 | A visitor's shared link shows the picture `share.jpg`. Set `VITE_SITE_URL` before building a hosted site. | Some apps need the full address of the picture, and the address is not known yet. |
| D78 | The date rules (`today in Pakistan`, `Monday of a week`, `closing time`) live in `shared/dates.js`. | The pages and the backend must agree on which day it is. |
| D79 | The Orders list shows New orders first, then the earliest day. | They are the only ones that wait for an answer. |
| D80 | The data library (TanStack Query) loads only with pages that need data, in `layouts/DataLayout.jsx`. | The landing page stays light. |
| D81 | Logging out loads the page again. | Everything private leaves the browser's memory. |
| D82 | The profit chart uses green to the right and red to the left of a zero line, with the amount written at every bar. | The two colors are hard to tell apart for some color-blind people, so side, sign and number carry the meaning too. |
| D83 | On the kitchen menu, one order is for one day. Dishes chosen on another day stay chosen, and the form says they are not in this order. | PRD rule: an order has one delivery date. Nothing disappears without a word. |
| D84 | The contract gained two common errors: 413 `TOO_LARGE`, and 404 `NOT_FOUND` for an address that does not exist. | Both can happen, and the first version did not name them. |
| D85 | `npm run demo-data` refuses to run when any kitchen owner exists. The automatic admin account alone does not stop it. | The admin is created on the first start, so a strict "no users at all" would block the normal order: start, then add demo data. |
| D86 | The demo data uses the real services and moves the clock from day to day. | Every business rule also applies to it, and there is no second way to write an order. |
| D87 | A wrong date or status in a page address is ignored. A broken page shows "This page stopped working" with a button to load again. | An old or mistyped link must never lead to an empty page. |
| D88 | A visitor on the login page causes one 401 answer in the browser's console. | The page asks who is logged in, and "nobody" is the correct answer in the contract. |
| D89 | In a spreadsheet, a dish name that starts with `=`, `+`, `-` or `@` gets a leading `'`. | Excel would otherwise run it as a formula. |
| D90 | Browser tests use one server and one database for each screen size. | Two sizes can run at the same time without disturbing each other. |
| D91 | New package: `compression` in the backend. | Text answers become about a third of their size. The blueprint asks for compressed pages, and this is the usual Express package for it. |
| D92 | The build also writes a `.br` copy of every script and style, and the backend sends that copy. | It is compressed once with the strongest setting, which would be too slow for every request. It saves another 14%. |
| D93 | `vite.config.js` puts shared code into four files: `react`, `parts`, `data` and `forms`. Every page is still its own file. | The browser asked for up to 39 small files and fetches six at a time. |
| D94 | The files of the first page, and its first request for data, start together (`lazy-pages.js`). | Before, the page waited for its layout, then for its content, and then for its data. |
| D95 | A page that has already been downloaded is drawn without `Suspense`. | React holds content back for 300 ms after it has shown an empty place. This happened twice on every private page. |
| D96 | Dates and amounts are written by our own short functions. A test compares them with the browser's formatter. | The browser's formatter needs 50 ms to start on a slow phone, and browsers disagree on "Sept" and "PM". |
| D97 | The heading font contains only Western European letters. | It carried a Vietnamese set that nobody here needs: 24 KB became 19 KB. |
| D98 | Private pages and tracking pages tell search engines not to list them (`noindex`). | They are private. Lighthouse lowers its search score for this, which is expected. |
| D99 | No `memo`, `useMemo` or `useCallback` was added. | The React Profiler shows one redraw for each key and none when a refresh brings no news. |
| D100 | The arrow of a question and the knob of a switch no longer slide. | They were not in the blueprint's table of allowed motion. |
| D101 | Replaced by D112. The first film was recorded from the website. | |
| D102 | A form stays busy until everything after its answer is on the screen, also the next page. | On a slow phone the button was free again while the next page was downloading, and six presses made six orders. |
| D103 | The contact form is switched off until its script runs (`useIsReady.js`). | The page arrives as ready HTML. The browser would send the form by itself and put the message into the address. |
| D104 | A deleted (hidden) dish answers 404 when someone saves it. Reading it still works. | Another tab said "saved", but the dish never appeared. Old orders and menus still need its name. |
| D105 | A recipe quantity is at least 0.001, and a name needs one visible character. | Smaller quantities cost nothing by mistake. A name of invisible characters looks like an error in the page. |
| D106 | The browser tests start the real app from `tests/e2e/server.js`, without the limits against flooding. | They create many kitchens from one address. The limits stay in the product and have their own test. |
| D107 | Firefox and WebKit are prepared in `playwright.browsers.config.js`, but were not run. Microsoft Edge was added. | Windows Smart App Control blocks their unsigned test versions. It protects the computer, so it was left on. |
| D108 | If the price changed while a customer was ordering, the tracking page names both totals. The order is not refused. | The backend's price is the right one (D33), but a customer must not pay more by surprise. The order can still be cancelled. |
| D109 | The complete look was redesigned on 28 December 2026. The plan is in `REDESIGN.md`. | The owner of the project asked for it and named a reference website. It replaces the looks of blueprint section 6, not its rules about data, money and honesty. |
| D110 | `GET /api/public/dishes` lists every dish that can be ordered now. The landing page shows only these. | Names, prices and portions on the front page are always the saved ones. The answer has no cost, profit or number of orders. |
| D111 | Replaced by D118 for customers with an account. Guests still order from one kitchen's own menu, one day at a time. | Each kitchen cooks, delivers and is paid by itself. |
| D112 | The film is an advertisement of 30 seconds: stock clips of cooking, then drawn scenes with example numbers. It plays without sound when it comes near. | It should tell the story, not show screens. With reduced motion it waits for a click. |
| D113 | Dishes use photos from a library of twenty (`shared/photos.js`). There is still no upload. | The PRD leaves uploads out. A library gives every kitchen good, licensed pictures without storing files of strangers. |
| D114 | `kitchens.is_demo` marks the fictional kitchens. The website says so beside their dishes. | Example prices must never look like real ones. |
| D115 | Customer quotes and special offers were asked for "where they exist". They do not exist, so there are none. | Nothing is invented. |
| D116 | An older database gets the two new columns when the backend starts (`addColumn` in `db/connection.js`). | Nobody loses saved work because of an update. |
| D117 | Customers got their own portal on 28 December 2026. The plan is in [CUSTOMER_PORTAL.md](CUSTOMER_PORTAL.md). Ordering without an account still works. | The owner of the project asked for it. It goes further than the PRD, which has no customer accounts. |
| D118 | One cart may hold dishes of several kitchens and days. Checkout makes one order for each kitchen and day, all or none. | The customer orders once, and every kitchen still gets its own order. All rules for orders stay in one function. |
| D119 | Logins are rows in the table `sessions`. The cookie holds a random text and the database only its fingerprint. | Logging out and a new password end a login at once, on every device. A signed token cannot do that. |
| D120 | There are no separate access and refresh tokens. One cookie lasts 7 days and is replaced every day. | JavaScript never sees it, so there is nothing more to protect. Two tokens would add code and no safety here. |
| D121 | A new customer must open the link in an email before the first login. Without mail settings, the email becomes a file in `data/outbox`. | An address that looks right is no proof that it exists. The step is never skipped, also not on a student's computer. Changed by D163: off for now. |
| D122 | Asking for a link always gives the same answer. Making an account says when the email is taken. | The first must not tell strangers who has an account. The second must help honest people, and is limited to 10 an hour. |
| D123 | A login with Google may join a customer account with the same email. It never opens an owner or admin account. If that customer account was never confirmed, its password is removed. | Google has checked the email. Owners and the admin have more rights and never confirmed theirs. Without the last rule, a stranger could prepare an account and wait. |
| D124 | The admin is the support team. The owner answers for her own orders. The admin cannot read conversations about orders. | These people already exist in the system. Private messages stay between the two who need them. |
| D125 | Every message carries a number made by the browser. The database accepts it once. | A lost answer or a second try can never show or save a message twice. |
| D126 | A message or an order is saved first. The live event leaves after the database has finished. | Nobody is told about something that is then lost. |
| D127 | Live events are only hints. Pages still read the truth from the API, every 15 seconds while the connection is lost. | One way to read data. A missed event does no harm. |
| D128 | Live events reach pages that are connected to the same running backend. | The project runs as one program. Several programs would need a message service such as Redis between them. |
| D129 | A new step "On the way" between Ready and Delivered. The owner may skip it. | Customers want to know it. A kitchen where people collect their food does not need it. |
| D130 | The customer's total is only compared. If a price changed, nothing is ordered and the page shows the new total. | Prices always come from the backend, and nobody pays more by surprise. |
| D131 | The profile picture comes from Google, or shows the first letters of the name. There is no upload. | It is enough to recognize somebody. |
| D132 | No offers and no ratings are shown. | There are none in the data. "Most ordered" and "New" are counted from real rows. |
| D133 | Two new packages in the backend: `ws` for the WebSocket and `nodemailer` for emails. The browser needed none. | Both jobs are easy to get wrong by hand. The login with Google uses only what Node.js already has. |
| D134 | An old database is changed when the backend starts, in one transaction. A copy is saved beside it first. | SQLite cannot change the rules of a column, so three tables are built again. If anything fails, the old file stays as it was. |
| D135 | The browser tests hash passwords quickly. | They make many accounts at the same moment. The real strength is used everywhere else. |
| D136 | Owners upload photos of their dishes. They are files in `data/uploads`; the database holds the name. | The owner of the project asked for it. Files keep the database small. No new package was needed. |
| D137 | The browser makes a photo smaller (1,200 px, JPG) before it is sent. The backend accepts only JPG, PNG and WebP, checked by the first bytes, up to 3 MB. | Phones make photos of many MB. Drawing it again also removes the place where it was taken. SVG can hold scripts, so it is refused. |
| D138 | The number of the kitchen is part of the photo's name. | So nobody can use, or delete, the photo of another kitchen. |
| D139 | The portal's menu has a second view: every kitchen, and the menu of one. It is part of the page "Menu". | The portal keeps its five pages. |
| D140 | A customer can write to a kitchen without an order. There is one such conversation for each customer and kitchen. | To ask what is available and what it costs. Questions about an order stay with that order. |
| D141 | A price that was agreed in a conversation is not changed by the website. The cook changes the price of the dish, or settles it at the door. | An order must only ever have a price that the backend knows. |
| D142 | Owners and the admin have the bell too. A new order says who ordered what. | One list, one API and one component for all roles. |
| D143 | The numbers in the menu come from one small request. Lists are loaded when they are opened. | Before, every page loaded whole lists only to count them. |
| D144 | While the live connection works, no page asks again by itself. A click and its live event together load the data once. | Fewer requests, the same truth. The 15 seconds of D11 remain for guests and lost connections. |
| D145 | The colors are coffee and cream, with green only for good news and small signs. The six saved names of menu colors stay: `aubergine` now shows coffee and `coriander` shows green. | The owner of the project asked for it. New names would need a change of every database, for no visible gain. |
| D146 | The footer has links in three groups and no other text. Demo kitchens are marked beside their dishes and prices. | The owner of the project asked for it. |
| D147 | "Log in as" and "Register as" let people choose customer or kitchen manager. The login itself stays one API, and the account decides which pages open. | Nobody can become a kitchen manager by pressing a button. Two logins would be two places for mistakes. |
| D148 | `npm run demo` starts the website with example data in `data/demo-shahkot`, on port 3001. | The demo can be shown at any time and never mixes with real data. |
| D149 | An email is checked in two steps, for customers and for kitchen managers. First: no typing mistake, no throwaway address, a name that Gmail allows, and a domain with a mail server. A customer must then also open the link in the email before the first login. | Made-up letters are refused at once. Whether a person really owns the address, only the link can prove. |
| D150 | If the internet is away while the domain is looked up, the address passes the first step. | The link still decides, and nobody is locked out by a slow network. |
| D156 | If the computer's own DNS server does not answer, a public one is asked (1.1.1.1, then 8.8.8.8). It only sees the domain, never the address. | On Windows, Node.js sometimes finds the wrong DNS server. Then the check would let everything pass without a word. |
| D157 | The map shows real streets and villages from OpenStreetMap, drawn by the package Leaflet. It is loaded only when a visitor scrolls near it. | The owner of the project asked for a real map. OpenStreetMap is free and needs no key. Its server sees the visitor's network address and which part of the map is shown, never the page or an account. |
| D158 | The film has 12 seconds in place of 30, and its box is never higher than 56% of the screen. The four steps of the week share one picture on about one screen. | The owner of the project found these parts too long. |
| D159 | After registering, both roles are led to the login page by itself. The email is filled in, and a message says what comes next. Registering a kitchen does not log in any more. | The owner of the project asked for it. Now both roles follow the same steps. |
| D160 | A customer still has to open the link in the email before the first login. The login page says so and can send a new link. | D149 stays: only the link proves that the address is real. Since D163 this happens only with `EMAIL_CONFIRMATION=true`. |
| D161 | The landing page shows ten dishes first and all of them after a click. | 28 cards were almost five screens long. |
| D162 | The movements are written in CSS. Nothing was taken over from a component library. Astryx and 21st.dev served as references only. | The project has its own design system (DESIGN.md), and a second one would double the download and the look. |
| D163 | A new customer can log in right after registering. The confirmation by email (D121) is the setting `EMAIL_CONFIRMATION`, off for now. | The student asked for it: the website has no mail account yet. The price: anybody can register an address that is not theirs. The database still notes that nobody confirmed it, so turning the setting on asks these customers for the link, and a login with Google ends every open login of such an account. |
| D164 | `npm run sample-kitchens` adds one demo kitchen with three dishes to every area, also to a database that is in use. All of them share one generated password. | The student wants customers to find food in every area. It only adds, in one transaction, and marks the kitchens as demo, so nobody takes the prices for real ones. One password lets any kitchen be shown quickly. It is random and stays in a file that Git ignores. Before a public launch, switch these kitchens off in the admin area. |
| D165 | The menus of demo kitchens repeat their last seven planned days, at the start of the server and every hour. | Otherwise the example menus would be empty after a week. A real kitchen always plans for itself. |
| D166 | With more than eight kitchens in a city, the map draws only the delivery circle of the kitchen nearest to the chosen area. | Forty circles on top of each other covered the map. |
| D167 | There is exactly one rider for each city. The server makes a missing one at its start, and the database refuses a second one. | The project asks for three riders, one per city. A new city in `shared/places.js` gets its rider by itself. An admin changes a rider's data or lets two riders change places, but cannot add one. |
| D168 | "Ready" asks the rider of the city of the customer's address. | The food is only worth a ride when it is cooked. The kitchen presses nothing extra. |
| D169 | A delivery has its own table and its own, finer status beside the status of the order. | Cooking and driving are two jobs. Old orders, reports and tests that know only the order's status stay right. |
| D170 | Only a rider who is switched on, available and not full is asked. Full means three deliveries at once; the admin can set 1 to 10. | A bag has a size. Two orders that become ready at the same moment are given out one after the other, inside a transaction. |
| D171 | A rider has 10 minutes to answer. After that, or after a no, the order waits, and the system does not ask the same rider again for it. | One silent phone must not stop an order. The rider can still take it from the list of waiting orders. |
| D172 | If nobody in the city can take it, the order waits and says why. Only the admin can give it to a rider of another city, and must write a reason. | The project forbids to quietly use another city's rider. An hour on the road with warm food is a decision for a person. |
| D173 | The kitchen can deliver an order itself as long as no rider has said yes. | This is how it worked before there were riders. Without it, one rider who is ill would stop a whole city. |
| D174 | Every change of an order is one line in `order_events`: when, who, which rider, why. Triggers in the database refuse to change or delete a line. | A history that can be edited proves nothing. The older table `order_status_history` stays, because the steps on the customer's page use it. |
| D175 | Saying no, giving back, failing, and every step of the admin need a reason. The kitchen needs one to cancel an order that it is already cooking. | The others see the reason, so they understand what happened. Before cooking nothing is lost, so the reason is optional. |
| D176 | The place comes from the GPS of the rider's own phone, and only while a delivery is accepted and not over. Only the last place is saved, and it is deleted afterwards. | A rider must not be followed in their free time. A place that nobody needs should not exist. The backend refuses a place without a delivery. |
| D177 | Only the customer of the order, its kitchen, its rider and the admin see the place. The public tracking link shows only the step. | A link can be passed on to anybody. |
| D178 | The place goes through the open WebSocket at most every 5 seconds, and through the normal API when that is closed. After 2 minutes without news the map says that it is old. | A weak connection is normal on the road. An old place that looks new would be a lie. |
| D179 | The arrival time is a rough span of minutes from the straight distance. It is shown only on the way to the customer, with a fresh place that is exact to 300 m. | There is no road map service. A wrong exact time is worse than none, and the page says how it was guessed. |
| D180 | The rider has two conversations for each order, one with the customer and one with the kitchen. They open when the rider accepts and close when the delivery is over. A new rider starts with an empty one. | What a customer writes to one rider is not for the next one, nor for the kitchen. Afterwards both sides can still read it. |
| D181 | The rider sees the street, the names and the phone numbers after accepting, and no longer when the delivery is over. Before, they see the two areas. | That is enough to decide, and a rider does not collect addresses. |
| D182 | Riders log in on the same page as everybody. The three passwords are generated and written into `data/demo-credentials.txt`, like the one of the admin. | A second login system would be a second place for mistakes. |
| D183 | A message shows "Delivered" when the page of the other person has received it, and "Read" when they opened the conversation. | "Sent" alone does not tell a customer whether the rider's phone is on. |
| D184 | One smaller scale for text, spacing and controls on every page. Text is 15 px on phones and 14 px on computers, controls are 40 px and 36 px high. This replaces the larger sizes from before. | The student found the pages too large. The sizes changed in `theme.css`, not page by page, so they stay equal. Inputs keep 16 px on phones, because an iPhone zooms in on smaller ones. |
| D185 | The website on the internet runs completely on Vercel's free plan. The backend runs there on one small computer that keeps its files, with the same SQLite file as at home. | The student wanted only Vercel, and free. A normal Vercel function keeps no files, and up to ten copies of it answered at once, so a login in one copy was unknown in the next. |
| D186 | The website's function passes requests on and wakes the computer. The backend there refuses every request without the key of the function. | Its address is public. Without the key, somebody could go around the limits against guessing passwords. |
| D187 | The list of dishes asks the database once for all kitchens, not twice for each. | With 75 kitchens it was about 155 questions for one page. Now it is 6 to 8. |
| D188 | The login page has a third choice, "Rider", and the footer has a part for riders. It is still the same login (D182). Nobody can register as a rider. | The login worked for riders, but no page said so. |
| D151 | Places are a fixed list in `shared/places.js`: Shahkot with its 33 villages and 5 towns nearby, 21 areas of Faisalabad and 15 of Lahore. | Free text cannot be filtered or measured. One list serves the pages and the backend. |
| D152 | A kitchen says how far it delivers: 3 to 30 km in a straight line. The backend refuses an order from farther away. | One number is easy for a cook. The road is longer than the line, so the cook chooses with that in mind. |
| D153 | A city in the filter shows the kitchens that cook there. An area or village shows the kitchens that deliver to it. | A customer in a village wants to know who comes to them, not who lives there. |
| D154 | Replaced by D157. The first map was drawn by the page itself. | |
| D155 | A kitchen from before this change has no place. It still takes every order, but a filter leaves it out until the owner chooses a place in the settings. | An update must not stop a kitchen that works. |

## 8. Where the PRD and the blueprint disagree

| Topic | PRD | Blueprint | Followed |
| --- | --- | --- | --- |
| Build order | Six stages | Seven stages | Blueprint. It says that its order replaces the PRD's. |
| Costing file | "All money calculations in the backend" | `shared/costing.js`, used by the frontend for live previews only | Blueprint. Every saved or reported number still comes from the backend. |
| Kitchen menu days | "This week's dishes by day" | Tests "an order for Monday placed on Sunday" | Both, through D26. |

## 9. Questions only the university can answer

The PRD lists these. They do not block the build.

1. Does the supervisor approve this topic and scope?
2. What are Riphah's rules on using AI tools, and how must their use be declared?
3. Does the department need a particular technology or a live hosted link?
4. Which report format and diagrams does the department expect?
