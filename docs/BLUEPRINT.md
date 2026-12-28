# Home Kitchen Manager: Development Blueprint

Seven prompts that take the project from planning to a tested website, run one after another in Claude Code.

## 1. Project overview

Home Kitchen Manager lets people who sell home-cooked food plan a weekly menu, take orders and see the profit on each dish. The PRD defines 18 pages, 10 features, 9 database tables, 8 business rules and 12 test cases.

This blueprint says how to build them, in what order, and how to prove each part works.

### What was checked, and what was found

| Area | Finding |
| --- | --- |
| Codebase | None was available to inspect. No project folder was connected, so this plan treats the project as a new build. |
| Requirements | The PRD is complete enough to build from. Its page, table and API lists are the source of truth. |
| Brand and images | No logo, photos or existing design system. Stage 2 creates the design system. |
| Student | A beginner who must explain the code in a viva, so simple code matters more than clever code. |

Prompt 1 checks the folder again before anything is built. If code does exist, it is analyzed and kept.

### How to use this blueprint

1. Create an empty folder. Put PRD.md and BLUEPRINT.md inside a subfolder named docs.
2. Open Claude Code in the main folder.
3. Type: Read docs/PRD.md and docs/BLUEPRINT.md. Execute Prompt 1 only, then stop.
4. Read the stage report. Check the completion criteria yourself.
5. Start a new session for the next stage, and change the number in the command.

Run one stage at a time. Each stage leaves its results in files, so a new session can continue without the old chat.

## 2. Roadmap

1 Plan → 2 Design system → 3 Public website → 4 All pages → 5 Backend (real data starts here) → 6 Polish → 7 Testing

| Stage | Main result | Needs | Files it leaves for the next stage |
| --- | --- | --- | --- |
| 1. Analysis and planning | A complete plan, with no feature code | PRD | ARCHITECTURE.md, API_CONTRACT.md, DECISIONS.md, ROADMAP.md |
| 2. Design system | Project setup, theme and reusable components | 1 | DESIGN.md, component gallery page |
| 3. Landing and public website | Landing, how it works, pricing, contact pages | 2 | Four finished pages, IMAGE_CREDITS.md |
| 4. Remaining frontend | The other 14 pages, using temporary sample data | 2, 3 | All 18 pages, list of sample-data files |
| 5. Backend and connection | Database, APIs, login; sample data removed | 1, 4 | Working product, passing API tests |
| 6. Motion, images, performance | Polish and speed, measured before and after | 5 | PERFORMANCE.md, product film |
| 7. Testing and security | Full audit, fixes and viva notes | 6 | TEST_REPORT.md, VIVA.md, README.md |

This order replaces the six-stage build plan and the build prompt inside the PRD. Everything else in the PRD still applies.

### Risks across the project

| Risk | Where it is handled |
| --- | --- |
| The frontend is built before the backend, so the two may not match | Stage 1 fixes the API contract. Stages 4 and 5 both follow it. |
| Sample data survives into the final product | Stage 5 deletes it, and an automatic check fails if any remains |
| Decoration slows the site or makes it look generic | Stage 2 sets motion limits, and Stage 6 measures the cost |
| The student cannot explain the code | Every stage ends with a short learning note and one small change she makes herself |

## 3. Shared rules

Every prompt follows these rules. The prompts do not repeat them.

### Scope and honesty

1. The PRD decides what the product does. This blueprint decides how and when it is built. If they disagree on anything except build order and the additions in section 4, follow the PRD and note it in docs/DECISIONS.md.
2. Look before you change. Read the existing files, and never assume that a file, API, package or feature exists.
3. Do only the current stage. If you find work for another stage, write it down in the stage report.
4. Never say that something works or passes unless you ran it in this session. Report anything not run as Not run, with the reason.
5. Never invent customer numbers, reviews, ratings, logos or market prices. Label demo data as fictional.

### Code

1. Use plain JavaScript, short files and clear names. A comment explains why, not what.
2. Reuse before you create. There is one button component, one API client and one costing file.
3. Add a package only if it is on the approved list in section 4, or if you record the reason in docs/DECISIONS.md.
4. Do not add layers, patterns or settings that the PRD does not need.
5. Every screen handles loading, empty, error and success.
6. Every screen works at 360 pixels wide, with a keyboard, and with reduced motion turned on.
7. Commands must work on Windows, macOS and Linux.
8. Keep secrets out of Git and out of the frontend.

### Money, dates and data

1. Store money as whole paisa (Rs 1 = 100 paisa), so totals never drift.
2. All costing formulas live in shared/costing.js. The backend uses it for every saved or reported number. The frontend may import it only for live previews.
3. Dates and closing times use Pakistan time ( Asia/Karachi ). A week runs from Monday to Sunday.
4. The backend finds the kitchen from the logged-in user, never from the request.

### At the end of every stage

1. Run the linter, the tests and the production build. Fix what fails.
2. Write docs/reports/stage-N.md : what was built, checks run with real results, known problems, and notes for the next stage.
3. Write docs/learn/stage-N.md in very simple English: what was built, how it works, five likely viva questions with answers, and one small change the student can make herself.
4. Commit the work to Git on the computer. Do not push or publish.
5. Stop and wait for approval.

## 4. Technical decisions

### Structure

```text
home-kitchen-manager/
  client/src/     pages, components, features, lib, styles
  server/src/     routes, services, db, middleware
  shared/         costing.js, schemas.js, order-status.js
  tests/e2e/      browser tests
  data/           SQLite file, created on first run, ignored by Git
  docs/           PRD, blueprint, decisions, reports, learning notes
  DESIGN.md       design rules, kept here so design tools can find them
```

A route receives a request, a service applies the business rules, and the database files store the result. The student needs to remember only that path.

### Approved packages

| Part | Packages | Why |
| --- | --- | --- |
| Frontend | React, React Router, Vite, Tailwind CSS, Lucide icons | Pages, navigation, build, styling and one icon set |
| Data loading | TanStack Query | Loading states, caching and automatic refresh |
| Charts | Recharts | Profit charts, loaded only on pages that need them |
| Validation | Zod | One set of rules shared by the forms and the backend |
| Backend | Express, bcryptjs, jsonwebtoken, cookie-parser, helmet, express-rate-limit | APIs, passwords, login and protection |
| Database | Node's built-in SQLite if the installed version supports it, otherwise better-sqlite3 | One file, no setup |
| Development | Vitest, Supertest, Playwright, axe-core, ESLint, concurrently, sharp | Tests, checks, one-command start and image resizing |

Check each package's current documentation before installing it. Do not rely on remembered versions.

### Additions to the PRD

These five items come from the development brief, not the PRD. Record them in docs/DECISIONS.md.

| Addition | Decision |
| --- | --- |
| Color picker | An owner picks one of six safe colors for her public menu page. This adds a menu_theme field to kitchens. |
| Live updates | The Orders and Track order pages refresh every 15 seconds while visible. This is easier to explain than WebSockets and enough for this product. |
| Photographs | Two or three real food photographs on public pages. Owners still cannot upload photos. |
| Product film | A silent recording of the real website, 20 to 30 seconds long, made in Stage 6. |
| Cursor trail | One section of the landing page, on computers with a mouse only. |

## 5. Tools, skills and connectors

These were checked in your Claude account. A tool that works there may not be set up in Claude Code, so each prompt first checks what is available and uses the fallback if a tool is missing.

| Tool | Status | Used for | Stages | Fallback |
| --- | --- | --- | --- | --- |
| 21st.dev connector | Connected | Finding React sections and components; checking UI code against design rules | 2, 3, 4, 6 | Build from the design system |
| Figma connector | Connected | Optional ER, use case and order-flow diagrams | 1, 7 | Mermaid diagrams in Markdown |
| Hallmark skill | Enabled | Direction and hero of the landing page | 3 | Section 6 of this blueprint |
| Unslop skill | Enabled | Reviewing finished screens for generic design | 3, 4, 6 | The checklist in Prompt 6 |
| Hairline skill | Enabled | One interactive line drawing of a tiffin box | 3 | Leave it out |
| Astryx skill | Not used | It teaches Astryx with StyleX, but this project uses Tailwind | None | None |
| Shopify page-clone skill | Not used | This is not a Shopify store | None | None |
| Shopify, Indeed and NexLev connectors | Not used | Stores, jobs and YouTube are unrelated to this product | None | None |
| Web search and page reading | Available | Current package documentation and image licenses | 1 to 7 | Ask the user |
| Browser automation | Available | Screenshots, browser tests and the film | 2 to 7 | Playwright, which is free |
| Claude Docs | Connected | Holds the PRD | 1 | docs/PRD.md |
| Git | Check in Prompt 1 | A saved version after every stage | 1 to 7 | None; install it |

The brief mentions "four other available resources" without naming them. The last four rows are the ones

assumed here.

When tools disagree, follow this order: the PRD, then this blueprint, then DESIGN.md, then the skill. For example, Unslop removes glows, but the two glows allowed in section 6 stay.

21st.dev components often arrive in TypeScript with extra packages. Copy the idea and structure, convert to

plain JavaScript, use this project's colors, and leave out the extra packages.

## 6. Design direction

The audience is a home cook on her phone in a busy kitchen, and a customer ordering from a WhatsApp link. The design should feel like a well-kept recipe notebook: warm, clear and exact about numbers.

### Three colors, each with a job

### Aubergine Turmeric Coriander

#5A1E46 #F2B12E #2F6F4E

| Role | Color | Use it for | Never use it for |
| --- | --- | --- | --- |
| Primary: aubergine | #5A1E46 | Main buttons, links, selected items, ingredient cost | Large backgrounds inside the app |
| Secondary: turmeric | #F2B12E | Packaging cost, "needs attention", one highlight per screen | Text on white, because contrast is only 1.89 to 1 |
| Secondary: coriander | #2F6F4E | Profit, paid, delivered, success | Decoration that has nothing to do with money or success |

Aubergine, turmeric and coriander come from the kitchen itself. Each one has a meaning, so color helps the user read numbers.

| Neutral or alert | Color | Use |
| --- | --- | --- |
| Ink | #241A21 | Main text, and text on turmeric |
| Muted | #6B5F67 | Secondary text |
| Control border | #8A7F87 | Input and checkbox borders |
| Line | #E4DEE2 | Dividers and card borders |
| Page and surface | #FAF9FB, #FFFFFF | Page background and cards |
| Danger | #B3261E | Errors, losses, reject and cancel |

Contrast was calculated for the main pairs:

| Pair | Ratio | Required |
| --- | --- | --- |
| White on aubergine | 12.29 | 4.5 |
| Ink on turmeric | 8.92 | 4.5 |
| White on coriander | 5.99 | 4.5 |
| White on danger | 6.54 | 4.5 |
| Muted on page | 5.79 | 4.5 |
| Control border on page | 3.66 | 3 |

### The signature: the price bar

Rs 230 ingredients Rs 20 packaging Rs 15 other cost Rs 135 profit

One bar splits a dish's selling price into ingredients, packaging, other cost and profit. For the PRD's biryani example, Rs 400 is Rs 230 + Rs 20 + Rs 15 + Rs 135. The bar appears on the landing page, in the dish list, in the dish editor and in reports. It is the one thing people should remember about this product.

### Type, spacing and motion

| Item | Decision |
| --- | --- |
| Headings | Bricolage Grotesque, weight 600 to 700 |
| Text and numbers | Source Sans 3, weight 400 and 600, with equal-width digits in tables |
| Font delivery | Free open-source fonts, stored in the project, with only the needed weights |
| Type sizes | 14, 16, 18, 22, 28, 36, 48 and 64 px; body text is never below 16 on public pages |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64 and 96 px |
| Corners | 6 px for controls, 10 for cards, 16 for dialogs |
| Breakpoints | 360, 640, 768, 1024 and 1280 px, designed from the phone upward |
| App layout | 240 px sidebar from 1024 px; five-item bottom bar on phones |
| Motion | 120 ms for feedback, 200 ms for menus, 400 ms for one reveal per section; one easing curve |
| Allowed glows | A soft aubergine ring when the main button is hovered, and a slow pulse on the current step of a live order |
| Not used | Dark mode, gradients on backgrounds or text, parallax, scroll hijacking, looping decoration |

### Menu color choices

The owner chooses from six presets. White text passes 4.5 to 1 on all of them, so she cannot create an unreadable menu.

| Aubergine | Coriander | Indigo | Brick | Teal | Charcoal |
| --- | --- | --- | --- | --- | --- |
| #5A1E46 | #2F6F4E | #2A4B8D | #9A3B26 | #1F6A73 | #3A3A40 |

## 7. Prompt 1: Analysis, architecture and planning

| Item | Detail |
| --- | --- |
| Objective | Turn the PRD into a buildable plan with no open technical questions |
| In scope | Folder check, architecture, API contract, database design, component list, risks |
| Out of scope | Pages, APIs and any feature code |
| Depends on | docs/PRD.md and docs/BLUEPRINT.md |
| Tools | Web search for package documentation; Figma or Mermaid for diagrams |

Prompt 1, for Claude Code

Role. You are the software architect for Home Kitchen Manager. This stage produces documents only.

Read first. docs/PRD.md completely, then sections 1 to 6 of docs/BLUEPRINT.md. Follow the shared rules in section 3.

**Step 1.** Check the folder. List every file. Record the operating system and the Node, npm and Git versions. If code already exists, document its pages, components, routes, APIs, database, login, packages, unfinished parts and security problems, with file paths. Plan to extend that code, not replace it. If there is no code,

write "New build" and continue.

**Step 2.** Check the tools. List which connectors and skills from section 5 are available in this session. Write the fallback for each missing one.

**Step 3.** Map the product. Create these in docs/ARCHITECTURE.md :

1. A table of all 18 pages: address, who can open it, purpose, main components, APIs used. Use these addresses:

| Group | Addresses |
| --- | --- |
| Public | /, /how-it-works, /pricing, /contact, /signup, /login, /k/:slug, /track/:code |
| Owner | /app, /app/ingredients, /app/dishes, /app/dishes/:id, /app/menu, /app/orders, /app/reports, /app/settings |
| Admin | /admin, /admin/kitchens |

2. Four user journeys, step by step: owner's first setup, owner's weekly routine, customer order and tracking, admin switching off a kitchen.
3. A table linking features F1 to F10 to their pages, APIs, tables and test cases. Every PRD item must appear.
4. A permission table: visitor, owner and admin against every API.
5. Reusable components, with where each is used.

**Step 4.** Design the database. Write the full design for the nine PRD tables plus menu_theme on kitchens. Include types, required fields, unique rules, foreign keys, indexes and allowed values. Money columns end in _paisa. Draw the ER diagram.

**Step 5.** Write the API contract. The PRD lists 30 API addresses with 38 operations. In docs/API_CONTRACT.md, describe every one: method, address, access, request fields with validation, success response, and each error with its status code and message. Use one error shape everywhere:

{ "error": { "code": "SOLD_OUT", "message": "Only 5 portions left.", "fields": {} } }

Stages 4 and 5 both depend on this file, so include one realistic example response for each API.

**Step 6.** Settle the unclear points. Record each decision, with its reason, in docs/DECISIONS.md. Start with these:

A suggested price that is already a multiple of Rs 10 stays the same.

An owner whose kitchen is switched off can still log in and see her records. Her menu is hidden and

new orders are refused.

Orders and portions are checked and saved in one database transaction.

All orders created in a calendar month count toward the Free limit, including cancelled ones.

The demo admin password is generated on first run and saved in a local file that Git ignores.

Add any other gap you find. Choose the simplest option that fits the PRD.

**Step 7.** Plan the remaining stages. Write docs/ROADMAP.md with the tasks for stages 2 to 7, their order, their dependencies and a risk list. Include performance targets from Prompt 6 and security checks from

Prompt 7.

**Step 8.** Review your own plan. Check that every page, feature, table, API, rule and test case in the PRD is

covered. List anything missing and fix it.

Then complete the end-of-stage steps. The linter, tests and build do not exist yet, so mark them "Not applicable". Set up Git if needed, and ignore data/, secrets and node_modules.

Completion criteria

All 18 pages, 10 features, 9 tables, 8 rules and 12 test cases are mapped

Every PRD API has a contract entry with an example response and its errors

The permission table has no empty cells

Every decision has a reason, and no feature code was written

## 8. Prompt 2: Design system and visual identity

| Item | Detail |
| --- | --- |
| Objective | Create the project and one consistent set of visual building blocks |
| In scope | Project setup, colors, type, spacing, components, component gallery, page layouts |
| Out of scope | Finished pages, backend APIs |
| Depends on | ARCHITECTURE.md, API_CONTRACT.md, DECISIONS.md from Stage 1 |
| Tools | 21st.dev for component references and UI checks; browser for screenshots |

Prompt 2, for Claude Code

Role. You are the product designer and frontend engineer for Home Kitchen Manager, a website that helps home cooks plan menus, take orders and see profit per dish.

Read first. Sections 3 to 6 of docs/BLUEPRINT.md, the four Stage 1 documents, and docs/reports/stage-1.md.

**Step 1.** Set up the project. Create the structure in section 4 with npm workspaces. Provide these commands: npm install, npm run dev, npm run build, npm start, npm test and npm run lint. The backend needs only one health-check address for now. In development, send /api requests from Vite to Express. In production, Express serves the built frontend.

**Step 2.** Create the theme. Put every color, font, size, space, corner, shadow and duration from section 6 in

one Tailwind theme file. Components must use those names and never a direct color value. Store the fonts in the project.

**Step 3.** Build the components. Look for references in 21st.dev first, then build these in plain JavaScript:

| Group | Components | Must include |
| --- | --- | --- |
| Actions | Button, IconButton, Link | Main, quiet and danger styles; loading and disabled |
| Forms | Field, Input, NumberInput, Select, Textarea, Checkbox, Switch | Label, help text and error connected for screen readers |
| Display | Card, Table, Badge, StatusBadge, StatNumber, Money, PriceBar | Money is the only way to show rupees |
| Feedback | Toast, Alert, EmptyState, ErrorState, Skeleton | A clear next step in plain words |
| Overlays | Dialog, ConfirmDialog, Drawer | Focus stays inside, Escape closes, focus returns |
| Navigation | PublicHeader, PublicFooter, Sidebar, BottomBar, Tabs | Current page marked by more than color |
| Special | WeekGrid, OrderSteps, ThemePicker, CategoryPicture | Works by keyboard and at 360 px |

On phones, a wide table becomes a list of labelled cards. It must not force the page to scroll sideways.

**Step 4.** Build the price bar carefully. PriceBar shows ingredients, packaging, other cost and profit as parts of the selling price. Each part has a written label and amount, so it is readable without color. If the dish loses money, the bar shows the full cost, marks the selling price on it and labels the loss in the danger

color. Test it with the biryani example and with a dish priced below cost.

**Step 5.** Draw the category pictures. Create six simple pictures in one style: rice, curry, barbecue, bread, sweets and drinks. Use flat shapes, the project colors and no text. Do not use emoji.

**Step 6.** Set interaction rules. Every control needs normal, hover, focus, pressed, disabled and loading states. Focus rings appear at once and are clearly visible. Animate only opacity, transform and color. Use

only the two glows allowed in section 6. With reduced motion on, remove movement and pulsing.

**Step 7.** Build three layouts. Public pages, the owner app and the admin area. The owner app has the sidebar on computers and a bottom bar on phones with Dashboard, Menu, Orders, Dishes and More.

**Step 8.** Build a gallery page. At /dev/components, show every component in every state. Leave this page out of the production build.

**Step 9.** Check. Take screenshots of the gallery at 360, 768 and 1280 px. Run an accessibility check with axe. If 21st.dev is available, run its UI code check. Fix real problems and record any advice you reject, with the

reason.

Then write DESIGN.md in the main folder with the rules above and an example of each component, and

complete the end-of-stage steps.

Completion criteria

One command installs the project and one command starts it

No component contains a direct color or font value

The gallery shows every component and state, and works by keyboard at 360 px

axe reports no serious or critical problems on the gallery

The price bar is correct for a profitable dish and for a loss

## 9. Prompt 3: Landing page and public website

| Item | Detail |
| --- | --- |
| Objective | Explain the product in seconds and lead a home cook to sign up |
| In scope | Landing, How it works, Pricing, Contact and FAQ |
| Out of scope | Login, sign up, ordering and app pages |
| Depends on | Design system and components from Stage 2 |
| Tools | Hallmark for the landing direction; 21st.dev for section references; Hairline for one drawing; Unslop for review |

Prompt 3, for Claude Code

Role. You are the designer and frontend engineer for the public website of Home Kitchen Manager. The

visitor is a home cook who sells food through WhatsApp. She wants to know whether each dish makes money.

Read first. Sections 3, 5 and 6 of docs/BLUEPRINT.md, DESIGN.md, and the PRD sections on the overview, plans and profit formulas.

**Step 1.** Plan the page. Before coding, write the landing page as a short outline: the message of each

section, what it shows and its layout. No two neighboring sections may share a layout. If Hallmark is available, use it for direction, but keep the colors, fonts and components from DESIGN.md.

**Step 2.** Build the landing page.

| Section | What it does | What it shows |
| --- | --- | --- |
| 1. Hero | States the promise in seven words or fewer, one sentence, and one main button: "Start free" | One real food photograph and the biryani price bar |
| 2. Cost demo | Lets visitors see where the money goes | Change price, ingredient cost or packaging, and the price bar updates |
| 3. The week | Explains the routine from menu to report | A Monday to Sunday strip that builds as the visitor scrolls |
| 4. What customers see | Shows ordering from a shared link | A working sample menu built from real components, marked "Sample" |
| 5. Dishes | Adds character | Category pictures with the cursor trail |
| 6. Plans | Compares Free and Pro honestly | Limits from the PRD; Pro marked as a demo |
| 7. Closing | Answers the last doubt | One short line and the same "Start free" button |

The cost demo imports shared/costing.js. Create that file now with the PRD formulas and test it with cases T1 and T2.

**Step 3.** Build the other three pages. How it works explains the seven PRD steps with product components. Pricing compares the plans and says that no real payment is taken. Contact and FAQ has six honest questions and a form with validation. The form sends to the API in the contract, so before Stage 5 it must show a clear "not available yet" message. It must not pretend to send.

**Step 4.** Find the photographs. Use two or three real photographs of South Asian home-cooked food or home cooking. Do not use restaurant scenes, office scenes or generated pictures. Look in Hallmark's photo

library, if available, and on free-license photo sites. For each one:

1. Confirm on the source page that the license allows free use.
2. Choose an original at least 2,000 px wide. Look at it to check that it is sharp and relevant.
3. Record the source link, photographer, license and date checked in docs/IMAGE_CREDITS.md.
4. Save it in the project. Do not load it from another website.
5. Create 640, 1024 and 1600 px versions in AVIF and WebP, with a JPEG fallback. Set width, height, crop position and useful alt text.

If you cannot confirm a license or download the file, list three candidate links for the user and use a category picture for now.

**Step 5.** Add the cursor trail. In section 5 only, category pictures follow the mouse and fade. Show at most six at once and reuse the same elements. Turn it off for touch screens, screens under 1024 px and reduced motion. It must never block a click or cover text.

**Step 6.** Add scroll reveals. Use one short fade and rise per section, started once by the browser's IntersectionObserver. Content must be visible even if JavaScript fails. Do not change how the page scrolls.

**Step 7.** Optional drawing. If Hairline is available, create one interactive line drawing of a stacked tiffin box for the How it works page. Hairline produces one HTML file, so show it in a frame that loads only when it is

near the screen. Leave it out if it adds more than 60 KB or distracts from the steps.

**Step 8.** Finish the basics. Add page titles, descriptions, a sharing image, a skip link, correct heading order

and a "not found" page. Use one main button style across the site.

**Step 9.** Review. Take screenshots at 360, 768, 1280 and 1920 px and look at them. Ask: if the name were changed, could this page belong to another product? If yes, strengthen the price bar, the food and the

wording. Then run Unslop in polish mode, if available.

Then complete the end-of-stage steps.

Completion criteria

The headline, sentence and main button are visible at 1280 × 800 and 360 × 740 without scrolling

The cost demo gives Rs 135 profit and a 33.75% margin for the biryani example

Every photograph has a confirmed license and a credit entry

No invented reviews, numbers or logos appear

All four pages work by keyboard and with reduced motion

## 10. Prompt 4: Remaining pages and complete frontend

| Item | Detail |
| --- | --- |
| Objective | Build the other 14 pages so the whole product can be clicked through |
| In scope | Sign up, login, kitchen menu, track order, 8 owner pages and 2 admin pages |
| Out of scope | Real APIs and the database |
| Depends on | API contract from Stage 1, components from Stage 2, public layout from Stage 3 |
| Tools | 21st.dev for dashboard and table references; Unslop for review; browser for screenshots |

Prompt 4, for Claude Code

Role. You are the frontend engineer for Home Kitchen Manager. Four public pages and the design system are finished. You will build the remaining 14 pages.

Read first. Section 3 of docs/BLUEPRINT.md, DESIGN.md, docs/ARCHITECTURE.md, docs/API_CONTRACT.md, and the PRD sections on features, pages and business rules.

**Step 1.** List the work. Compare the 18 pages in the plan with the pages that exist. Write the missing pages, their components and their states in the stage report.

**Step 2.** Create one API client. All requests go through client/src/lib/api.js. Until Stage 5, it may return sample data that exactly matches the examples in the API contract.

Sample data is temporary. Keep it all in client/src/fixtures/ and switch it on with one development setting, VITE_USE_FIXTURES. The production build must refuse to run while that setting is on. Show a small "Sample data" label on screen when it is on.

**Step 3.** Build the pages in this order.

| Page | Key details |
| --- | --- |
| Sign up, Login | Clear rules before submitting; one message for any wrong email or password; show-password button |
| Ingredients | Fast add and edit; unit next to price; a note showing how many dishes use it |
| Dishes | Price bar, profit and margin for each dish; losses easy to spot; sort by profit |
| Dish editor | Recipe rows; live cost, profit and suggested price; warning before leaving unsaved work |
| Weekly menu | Seven days; portion limits; copy last week; share link with a copy button |
| Kitchen menu | Opens fast on a phone; pick a day, add portions, then name, phone and address; total and delivery fee always visible |
| Track order | Order steps, items and total; cancel button only while the order is New |
| Orders | Filters by day and status; portions to cook; details in a drawer; only allowed next steps are offered |
| Dashboard | Today first: orders to handle, portions to cook, then the week's profit and best dish |
| Profit report | Week selector, totals, one main chart, dish table, print layout |
| Settings and plan | Kitchen details, closing time, delivery fee, menu color picker with preview, demo upgrade |
| Admin overview, Admin kitchens | Totals, messages, search, and an on/off switch that asks for confirmation |

**Step 4.** Protect the routes. Visitors who open an owner or admin page go to login, then return to the page

they wanted. Owners cannot open admin pages. This is only for convenience, because the backend enforces the real rule in Stage 5.

**Step 5.** Build every state. Each page needs loading, empty, error, success and "nothing matches the filter". An empty page tells the user what to do next, such as "Add your first ingredient". Also handle long dish names, zero portions, a sold-out day, a closed day, a hidden kitchen and the Free plan limit.

**Step 6.** Build the forms properly. Use the shared Zod rules. Show errors beside the field, move focus to the first error, keep what the user typed after a failure, and block double submission. Phone numbers accept 03XXXXXXXXX and +923XXXXXXXXX.

**Step 7.** Keep it one product. Use existing components. If a page needs something new, add it to the design system and gallery first. Give each app screen one main action, and keep decoration out of the owner app.

**Step 8.** Test. Write browser tests for the four user journeys using sample data. Take screenshots of all 18 pages at 360 and 1280 px, look at each one, and fix problems. Run axe on every page.

Then list every sample-data file and where it is used, because Stage 5 must remove them all. Complete the end-of-stage steps.

Completion criteria

All 18 addresses open, and none is a placeholder

Every page has its loading, empty and error states

The four user journeys pass in browser tests with sample data

No page scrolls sideways at 360 px

All sample data is in one folder, and a production build refuses to use it

## 11. Prompt 5: Backend, APIs and connection

| Item | Detail |
| --- | --- |
| Objective | Make every button and form work with real, saved data |
| In scope | Database, services, APIs, login, permissions, connection, removal of sample data |
| Out of scope | New features or visual redesign |
| Depends on | API contract from Stage 1 and all pages from Stage 4 |
| Tools | Web search for package documentation; browser for checking real behavior |

Prompt 5, for Claude Code

Role. You are the backend engineer for Home Kitchen Manager. The frontend is complete but uses sample data. You will build the real backend and connect it.

Read first. Section 3 of docs/BLUEPRINT.md, docs/API_CONTRACT.md, docs/ARCHITECTURE.md, docs/DECISIONS.md, docs/reports/stage-4.md, and the PRD sections on business rules, technical design, security and test cases.

**Step 1.** Compare before coding. Make a table of every frontend action, its API in the contract and its

database tables. Mark each one "matches", "missing" or "different". Fix differences by following the contract. If the contract itself is wrong, correct it and record the reason.

**Step 2.** Create the database. On first run, create the SQLite file, tables and indexes. Turn on foreign keys.

Use only prepared statements. A second run must not damage existing data.

**Step 3.** Build login and permissions.

1. Hash passwords with bcrypt. Accept 8 to 72 bytes, because bcrypt ignores anything longer.
2. Keep the login token in an HTTP-only, SameSite=Lax cookie that lasts 7 days. Mark it Secure when the site runs on HTTPS.
3. Read the user's role and kitchen from the database on every request.
4. For every request that changes data, also check that it came from this website.
5. If an owner asks for another kitchen's record, answer 404, so she cannot tell that it exists.

**Step 4.** Build in small working slices. For each slice: write the service, add the API, test it, connect the page, delete that slice's sample data, then check the page in a browser.

| Order | Slice | Watch for |
| --- | --- | --- |
| 1 | Sign up, login, logout, settings | Unique kitchen address; the menu color must be one of the six presets |
| 2 | Ingredients and dishes | Hide instead of delete when in use; costs come from shared/costing.js |
| 3 | Weekly menu | Copy last week skips hidden dishes and tells the owner |
| 4 | Public menu and ordering | Closing time, portion limit, saved price and cost, tracking code |
| 5 | Order management | Only allowed status changes; portions return on reject or cancel |
| 6 | Dashboard and reports | Only delivered orders; correct week in Pakistan time |
| 7 | Plans, admin and contact | Limits checked in the backend; CSV download for Pro only |

**Step 5.** Make ordering safe. The browser sends only dish choices, quantities and customer details. The backend looks up prices and calculates totals itself. In one transaction, it checks the kitchen, day, closing

time, plan limit and portions left, then saves the order. If two people want the last portion, only one succeeds. Create tracking codes with Node's crypto, at least 16 characters long.

**Step 6.** Connect the frontend. TanStack Query loads and caches data. After a change, refresh only the affected data. Refresh Orders and Track order every 15 seconds while the page is visible, and stop when it is hidden. An expired login sends the user to the login page. Show backend messages beside the correct field.

**Step 7.** Handle failure. Use one error handler with the agreed error shape. Never send stack traces, SQL or file paths to the browser. Keep passwords, tokens, phone numbers and addresses out of the logs.

**Step 8.** Add demo data. Create fictional data with a separate command: two kitchens, eight dishes and four weeks of orders. Generate demo passwords and save them in the ignored local file. Never run this over a database that already has users.

**Step 9.** Remove all sample data. Delete client/src/fixtures/, the VITE_USE_FIXTURES setting and the label. Add an automatic check that fails if any of them returns.

**Step 10.** Test. Automate PRD cases T1 to T12. Test every API for success, bad input, no login and wrong role. Run the four user journeys in a browser against the real backend. Restart the server and confirm that the data is still there.

Then complete the end-of-stage steps.

Completion criteria

Every action in the Step 1 table is marked "matches"

T1 to T12 pass as automatic tests

No sample data remains, and the automatic check proves it

Prices changed in the browser do not change the saved order total

Data survives a restart, and the four journeys pass with the real backend

## 12. Prompt 6: Motion, images and performance

| Item | Detail |
| --- | --- |
| Objective | Make the finished product feel polished and fast, with measurements to prove it |
| In scope | Motion, hover effects, image delivery, product film, speed, phone performance |
| Out of scope | New features, new pages, new colors |
| Depends on | The connected product from Stage 5 |
| Tools | Lighthouse and browser tools for measuring; 21st.dev UI check; Unslop for a final visual pass |

Prompt 6, for Claude Code

Role. You are the frontend performance engineer for Home Kitchen Manager. The product works. Improve how it feels and loads without changing what it does.

Read first. Sections 3 and 6 of docs/BLUEPRINT.md, DESIGN.md, docs/IMAGE_CREDITS.md and docs/reports/stage-5.md.

**Step 1.** Measure first. Build for production, load the demo data and run Lighthouse in phone mode three times on five pages: Landing, Kitchen menu, Dashboard, Orders and Profit report. Record the middle result in docs/PERFORMANCE.md. Do not optimize anything before this.

| Measure | Target |
| --- | --- |
| Main content visible (LCP) | 2.5 seconds or less |
| Layout movement (CLS) | 0.1 or less |
| Blocked time (TBT) | 200 ms or less |
| Landing page JavaScript, compressed | 150 KB or less |
| Main photograph on a phone | 120 KB or less |
| Lighthouse accessibility | 95 or more |

**Step 2.** Fix the largest causes first. Work from the measurements. Usual causes are oversized images, charts loaded on every page, unused font files and repeated database queries.

Load owner, admin and chart code only when needed.

Load the hero photograph early, and later images only when near the screen.

Preload only the fonts used at the top of the page.

Use the React Profiler to find components that render too often. Add memo, useMemo or useCallback only where the profiler shows a benefit.

Check slow database queries and add an index where it helps.

Set long caching for built files. Never cache private API responses in shared caches.

**Step 3.** Check the images. Confirm that every photograph is relevant, licensed, sharp and correctly cropped at 360, 768 and 1280 px. Phones must not download the computer-sized version. Keep the total at

two or three photographs.

**Step 4.** Finish the motion. Review every animation against this table and remove anything else.

| Place | Effect | Purpose |
| --- | --- | --- |
| Buttons and links | Color change in 120 ms; soft ring on the main button | Shows it can be clicked |
| Dialogs, drawers, toasts | Fade and small slide in 200 ms | Shows where it came from |
| Public page sections | One fade and rise, 400 ms, once | Guides reading |
| Week strip on landing | Days fill in as they enter the screen | Explains the routine |
| Price bar | Parts resize smoothly with transform | Shows what changed |
| Current order step | Slow, soft pulse | Shows that the order is live |
| Dishes section | Cursor trail on computers | Adds character in one place |

Animate only opacity, transform and color. Do not use scroll listeners that run on every frame. With reduced

motion on, show the final state at once.

**Step 5.** Record the product film. Use Playwright to record the real website with demo data for 20 to 30

seconds: add a dish, see the profit, place an order, see it arrive. Use no sound, and show no personal data. Export MP4 and WebM under 3 MB each, with a poster image. Place it in section 4 of the landing page with play and pause controls and a text description. It loads only when the visitor presses play.

**Step 6.** Test on a slow phone. Use browser settings for a slow network and a processor slowed four times. Check scrolling, typing in the dish editor and placing an order. Nothing may jump while loading.

**Step 7.** Final visual check. Look at all 18 pages and answer each question. Fix every "no".

Is there one clear main action and one point of focus?

Are similar items the same size, aligned and evenly spaced?

Does each color keep its meaning from section 6?

Is every sentence specific to home cooks?

Is the page free of gradients, extra glows, emoji icons and cards inside cards?

**Step 8.** Measure again. Repeat Step 1 on the same computer. Report before and after. If a target is missed, state the real number and the reason. Run all earlier tests again.

Then complete the end-of-stage steps.

Completion criteria

PERFORMANCE.md has real before and after numbers for five pages

Every target is met, or the miss is explained

Every remaining animation is in the approved table and respects reduced motion

The film shows the real product and loads only on request

All Stage 5 tests still pass

## 13. Prompt 7: Testing, security audit and final verification

| Item | Detail |
| --- | --- |
| Objective | Find what is broken, fix it, and show honest proof |
| In scope | All testing, security audit, fixes, final documents |
| Out of scope | New features |
| Depends on | The optimized product from Stage 6 and all earlier reports |
| Tools | Playwright, axe, Lighthouse, npm audit; Figma or Mermaid for final diagrams |

Prompt 7, for Claude Code

Role. You are the test and security engineer for Home Kitchen Manager. Assume that bugs exist, and try to break the product. Test only this local project.

Read first. Section 3 of docs/BLUEPRINT.md, the whole PRD, docs/API_CONTRACT.md, docs/ARCHITECTURE.md and all stage reports.

**Step 1.** Start clean. Copy the project to a new folder without node_modules or data/. Follow the README exactly: install, start, load demo data, build. Fix any missing step.

**Step 2.** Write the test plan. In docs/TEST_REPORT.md, list every test with a number, steps, expected result, actual result, status and evidence. Status is Pass, Fail, Fixed or Not run. Fill in the actual result only after running the test.

**Step 3.** Test the functions. Cover all 18 pages, features F1 to F10, PRD cases T1 to T12 and the four journeys through the browser. Then test the edges:

Zero, negative, decimal and very large numbers; very long names; Urdu text; pasted spaces

An order one minute before and one minute after closing time

An order for Monday placed on Sunday, and a report at the start of a new year

The 10th and 11th dish, and the 50th and 51st order, on the Free plan

Double clicks, the back button, page refresh during an order, two open tabs, and an expired login

The server stopped while a form is being submitted

**Step 4.** Check every API. For each one, compare the real response with the contract. Test it as a visitor, an owner, a different owner and an admin. The results must match the permission table from Stage 1.

**Step 5.** Audit security. Run each attack and record what happened.

| Risk | What to try | Expected result |
| --- | --- | --- |
| Broken access control | Read and change kitchen B's records as owner A, on every API with an ID | 404, and nothing changes |
| Raised permissions | Send role, plan or kitchen_id in sign up and settings requests | Ignored or refused |
| Login attacks | Try many passwords; compare messages for known and unknown emails | Slowed down; same message |
| Session problems | Use a changed, expired or missing token; use the back button after logout | Refused |
| Injection | Put SQL text in search, forms and addresses | Treated as plain text |
| XSS | Put script and image tags in names, notes and messages | Shown as text; never runs |
| CSRF | Submit a change from a page on another address | Refused |
| Price tampering | Change prices, totals and quantities in an order request | Backend values are used |
| Tracking codes | Guess codes repeatedly | Not found, then slowed down |
| CSV formulas | Name a dish =1+1 and open the CSV | Shown as text |
| Data exposure | Read API responses, errors, logs and built files | No passwords, tokens, paths or secrets |
| Settings | Check security headers, cookie flags and allowed origins | Safe in the production build |
| Packages | Run npm audit ; look for unused packages | No unexplained high or critical issue |

File uploads do not exist in this product. Confirm that, and mark the upload test "Not applicable".

**Step 6.** Test access and devices. Run axe on every page. Complete the four journeys with the keyboard only. Check 200% zoom and reduced motion. Test in Chromium, Firefox and WebKit at 360, 768 and 1280 px. A real phone or screen reader may not be available; if so, mark it "Not run" and tell the user how to

check.

**Step 7.** Record and fix problems. Give each problem a severity, cause, fix and proof.

| Severity | Meaning | Action |
| --- | --- | --- |
| Critical | Data leak, login bypass or lost data | Fix before anything else |
| High | A main journey fails, or money is wrong | Fix in this stage |
| Medium | A feature is partly broken, with a way around it | Fix, or explain why not |
| Low | Small visual or wording problem | Fix if simple, otherwise list it |

For every Critical or High problem, first write a test that fails, then fix the code until it passes.

**Step 8.** Run everything again. After the last fix, run the full set: linter, all tests, production build and

Lighthouse. Record the date, commands and results. If a fix came after a test, that old result no longer counts.

**Step 9.** Prepare the final documents.

1. README.md : what it is, requirements, start commands, demo data, common problems.
2. Diagrams that match the final code: ER, use case and order flow.
3. docs/VIVA.md in very simple English: each module explained, 40 likely questions with answers, and a five-minute demo script.
4. docs/AI_USE.md : an honest statement of which work was done with AI tools, for the student to adapt to her university's rules.
5. The final checklist in section 14, completed with evidence.

**Step 10.** Give a clear verdict. Say "Ready", "Ready with known issues" or "Not ready". List every open issue and every test that was not run. Do not soften the result.

Then complete the end-of-stage steps.

Completion criteria

A clean copy installs and starts by following only the README

Every test has an actual result or is marked "Not run" with a reason

No Critical or High problem remains open

The full set of checks passed after the final fix

The final documents match the finished code

## 14. Final readiness checklist

Stage 7 fills this in. Tick an item only when there is evidence, such as a test name, a report or a screenshot.

| Area | Item | Done | Evidence |
| --- | --- | --- | --- |
| Product | All 18 pages and features F1 to F10 work with real data | Yes | TEST_REPORT sections 3 and 5 |
| Product | No sample data, placeholder text or invented claims remain | Yes | `unit/no-sample-data`; the texts were read. Demo data is marked as fictional |
| Costing | The biryani example gives Rs 265 cost, Rs 135 profit and a Rs 450 suggested price | Yes | T1, T2 |
| Costing | Old orders and reports stay the same after a price change | Yes | T6 |
| Orders | Portions cannot be oversold, even by two orders at once | Yes | T4, also with two server programs |
| Design | Colors, type and components match DESIGN.md on every page | Yes | `unit/design-rules`; all pages were looked at |
| Design | Every photograph has a confirmed license and credit | Yes | IMAGE_CREDITS.md, twenty dish photos, Unsplash License |
| Access | All journeys work by keyboard, at 360 px and with reduced motion | Yes | TEST_REPORT J1 to J4, D2 to D6. In Chromium and Edge only |
| Speed | Performance targets are met or explained | Yes | PERFORMANCE.md. Some are missed on slow connections, with the reason |
| Security | Kitchens are fully separated, tested on every API with an ID | Yes | T7, S1, TEST_REPORT section 5 |
| Security | No secrets in Git, the built files or the logs | Yes | S15, S16, S17 |
| Quality | Linter, tests and production build pass after the final change | Yes | TEST_REPORT section 1 |
| Demo | The website starts with one command on the demo laptop | Partly | `npm start` works on this computer. If another laptop is used for the demo, try it there |
| Demo | A backup recording of the demo is saved | Partly | The 30 second film on the front page tells the idea. A recording of the whole demo is for the student to make |
| Student | She can explain login, ordering and profit without notes | No | Only the student can do this. VIVA.md helps |
| Student | She has made and explained at least one change per stage | No | Only the student can do this. See the last table of VIVA.md |
| University | The supervisor has approved the topic and scope | No | The student has to ask |
| University | AI use is declared according to Riphah's rules | No | AI_USE.md is a draft. The student has to check the rules |

A limit to know about. SQLite and one server suit a final year project and a small number of kitchens. A public launch would also need permanent hosting, backups, HTTPS, a privacy policy and real payment handling.
