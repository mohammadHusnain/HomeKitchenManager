# Speed

## Now: the customer portal

Measured on 28 December 2026 with Lighthouse 13 in normal phone mode, the production build and demo data. Each number is the middle one of three runs.

| Page | Speed score | LCP (s) | CLS | TBT (ms) | Scripts (KB) | Everything (KB) |
| --- | --- | --- | --- | --- | --- | --- |
| Portal home | 99 | 0.76 | 0.001 | 95 | 142 | 385 |
| Portal menu | 96 | **2.68** | 0.001 | 94 | 139 | 455 |
| Portal orders | 98 | 0.76 | 0.001 | 157 | 137 | 195 |
| Messages | 99 | 0.76 | 0.001 | 127 | 140 | 197 |
| Login | 99 | 0.76 | 0.000 | 127 | 161 | 214 |
| Landing | 99 | 2.04 | 0.000 | 48 | 134 | 358 |
| Dashboard | 96 | **2.57** | 0.000 | 136 | 136 | 195 |

- The target for LCP is 2.5 s. The portal menu misses it by 0.18 s and the dashboard by 0.07 s.
- 0.76 s is too good to be true. Lighthouse sometimes takes the first gray shapes for the content. Before the last change it reported 3.07 s for the portal home, so expect about 2.5 to 3 s.
- The server sent the larger gzip copy of a few scripts here, because it was started before the last build. After a normal start, about 6 KB less are sent.
- Accessibility is 100 on all seven pages.
- Lighthouse failed to start its recording several times. Those runs were repeated.
- The method with really applied slowness (below) was **not repeated**.

What made the portal faster:

| Change | Portal home | Portal menu |
| --- | --- | --- |
| First version | 3.30 s, 509 KB | 3.04 s, 637 KB |
| On phones the photo of a dish is small and stands beside the text | 3.07 s, 379 KB | 2.82 s, 474 KB |
| The home data is asked for together with the login. The menu no longer loads the form rules | 0.76 s (see above), 385 KB | 2.68 s, 455 KB |

The live connection uses the WebSocket that every browser has, so it added no package to the pages.

**Requests.** After these measurements, the requests of the pages after a login were counted and reduced (D143, D144). The pages load the same scripts and pictures as before, so the table above was **not measured again**.

| Page | Before | Now |
| --- | --- | --- |
| Owner's dashboard | 7 requests, two of them the same | 3 |
| Every other page of an owner | 3, and the numbers in the menu came from a whole list | 3, with one small request for the numbers |
| Every page of the portal | 4 or 5, with the whole cart, bell and message lists | 3 |
| One click on an order | The list twice | The list once |
| The open list of orders or dashboard, each minute | 4 | 0, while the live connection works |

Two of the three are always the same: who is logged in, and the numbers in the menu. `tests/e2e/requests.spec.js` fails when a page asks for more.

**Database.** Tried with 20,120 orders, 80,512 steps, 60,003 messages, 6,002 conversations and 20,080 notifications, 15 requests each:

| Address | Middle (ms) | Slowest (ms) |
| --- | --- | --- |
| `GET /customer/home` | 16.7 | 40.6 |
| `GET /customer/dishes` | 15.1 | 24.0 |
| `GET /customer/orders` | 2.7 | 4.3 |
| `GET /customer/orders/:reference` | 1.1 | 2.2 |
| `GET /conversations` as a customer | 2.9 | 4.5 |
| `GET /conversations` as an owner with 6,000 of them | 21.3 | 27.7 |
| `GET /conversations/:id/messages` | 2.2 | 5.4 |
| `GET /orders` as the owner | 2.2 | 3.5 |

## Earlier: after the redesign

The same method, before the customer portal.

| Page | Speed score | LCP (s) | CLS | TBT (ms) | Scripts (KB) | Everything (KB) |
| --- | --- | --- | --- | --- | --- | --- |
| Landing | 98 | 2.24 | 0.000 | 81 | 119 | 342 |
| Kitchen menu | 97 | **2.68** | 0.000 | 32 | 129 | 273 |
| Dashboard | 97 | **2.52** | 0.000 | 102 | 131 | 187 |
| Orders | 98 | 2.49 | 0.000 | 63 | 131 | 184 |
| Profit report | 100 | 0.76 | 0.007 | 68 | 242 | 294 |

- The target for LCP is 2.5 s. The kitchen menu misses it by 0.18 s, because it now shows a photo of every dish. The dashboard misses it by 0.02 s.
- 0.76 s for the report is too good to be true. Lighthouse sometimes takes the first gray shapes for the content.
- Accessibility is 100 on all five pages.
- The method with really applied slowness (below) was **not repeated** after the redesign.

How the photos and the film stay light:

| What | Size |
| --- | --- |
| One dish photo in a card on a phone (AVIF, 480 px) | 20 KB on average |
| One large dish photo (AVIF, 960 px) | 57 KB on average |
| First picture of the film | 29 KB |
| Film on a phone | 0.5 MB |
| Film on a computer | 1.6 to 1.7 MB |

Photos below the screen are downloaded when they come near. The film is downloaded only when its place comes near, and with reduced motion only after a click. Browser tests check this, and that nothing jumps while the page is scrolled. All motion is CSS, without an animation library.

## Even earlier: before and after Stage 6

The rest of this page is the oldest measurement, from before the redesign.

Everything here was measured on one Windows 11 computer on 28 December 2026, with the production build, demo data and Lighthouse 13 for phones. Each number is the middle one of three runs. "Before" is the code of Stage 5.

LCP is when the main content is visible. CLS is how much the page jumps. TBT is how long the page is too busy to answer a touch. Lower is better for all three.

### Lighthouse, normal phone mode

Lighthouse loads the page fast and then estimates a slow phone. "After" is the final run, at the end of Stage 7.

| Page | Speed score | LCP (s) | CLS | TBT (ms) | Scripts (KB) | Everything (KB) |
| --- | --- | --- | --- | --- | --- | --- |
| Landing | 99 → 100 | 2.18 → 1.74 | 0.002 → 0.002 | 36 → 28 | 383 → 109 | 604 → 252 |
| Kitchen menu | 81 → 98 | 4.90 → 2.41 | 0.006 → 0.000 | 118 → 43 | 493 → 120 | 594 → 185 |
| Dashboard | 82 → 99 | 4.75 → 0.76 | 0.000 → 0.000 | 96 → 104 | 404 → 122 | 511 → 192 |
| Orders | 84 → 97 | 4.62 → **2.58** | 0.000 → 0.000 | 64 → 80 | 420 → 123 | 521 → 189 |
| Profit report | 74 → 96 | 6.98 → 2.48 | 0.007 → 0.007 | 166 → 141 | 810 → 217 | 909 → 282 |

Two of these numbers are not steady:

- **0.76 s for the dashboard is too good to be true.** Lighthouse sometimes takes the first gray shapes for the content. In an earlier run it did so on four pages. Expect about 2.5 s.
- **TBT on the report was 430 ms in an earlier run.** Drawing the chart is one long piece of work, and only sometimes does it fall into the time that Lighthouse counts.

Accessibility is 100 on all five pages, before and after.

### Lighthouse with the slowness really applied

Here the network and the processor were really slowed down (1.6 Mbps, 150 ms delay, processor four times slower). The old and the new build were first measured in turns, so that a busy computer affects both. The last column is the final run.

| Page | Speed score | LCP (s) | TBT (ms) | Final run: score, LCP, TBT |
| --- | --- | --- | --- | --- |
| Landing | 88 → 92 | 2.74 → 2.76 | 263 → 148 | 89, 2.81 s, 215 ms |
| Kitchen menu | 61 → 81 | 8.18 → 3.86 | 201 → 126 | 81, 3.75 s, 167 ms |
| Dashboard | 60 → 77 | 8.27 → 4.47 | 184 → 87 | 77, 4.42 s, 85 ms |
| Orders | 63 → 77 | 8.92 → 4.44 | 130 → 106 | 77, 4.43 s, 78 ms |
| Profit report | 47 → 62 | 8.76 → 4.38 | 656 → 642 | 59, 4.42 s, 701 ms |

### Targets

| Target | Result |
| --- | --- |
| LCP 2.5 s or less | Normal mode: met on four pages, and **missed on Orders by 0.08 s**. With real slowness it is **missed on all five**: landing 2.8 s, menu 3.8 s, private pages about 4.4 s |
| CLS 0.1 or less | Met: 0.009 at most |
| TBT 200 ms or less | Normal mode: met in the final run, but the report can reach 430 ms. With real slowness the **report misses it with 701 ms**, and the landing page with 215 ms |
| Landing page scripts 150 KB or less | Met: 109 KB |
| Main photograph on a phone 120 KB or less | Met: 73 KB |
| Lighthouse accessibility 95 or more | Met: 100 |

Why some were missed:

- **Profit report.** Drawing the chart with Recharts is one piece of work of about 435 ms on a slow phone. The numbers are already on the screen by then, because the chart starts after them. A hand-made chart would be faster, but the PRD names Recharts.
- **Private pages with real slowness.** The page needs its scripts, then the login check and the data. On a connection of 1.6 Mbps the 190 KB alone need about one second. The time was halved. Building the pages on the server would help more, but that is a different architecture.

### What made the difference

| Change | Why |
| --- | --- |
| Every answer is compressed. Scripts and styles use a ready-made Brotli copy | Text is about 70% smaller |
| Shared code sits in four files instead of up to 39 small ones | A browser fetches only six at a time |
| The page, its layout and its first data are requested together | They used to wait for each other |
| The chart, the order form, and the owner and admin pages load only when needed | A customer never downloads owner pages |
| Dates and amounts are written by short functions of our own | The browser's formatter needs 50 ms to start on a slow phone |
| The heading font holds only the letters we use | 24 KB became 19 KB |

### On a slow phone

The same slowness, tried by a script in Chromium at 360 px.

| Action | Result |
| --- | --- |
| Scrolling the landing page | Middle frame 16.6 ms, worst 25 ms |
| Typing in the dish editor | Slowest answer to a key 64 ms |
| Typing in the order form | Slowest answer to a key 80 ms |
| Opening the kitchen menu | Usable after 2.07 s |
| Placing an order | Tracking page shown after 0.95 s |
| Jumping while the owner pages load | None |

### React Profiler

One redraw for each key or click, 25 to 37 ms with the processor slowed four times. No redraw when a refresh brings no news. So no `memo`, `useMemo` or `useCallback` was added (D99).

### Database

Tried with 20,119 orders in one database. The slowest API answer took 11 ms, so no index was added.
