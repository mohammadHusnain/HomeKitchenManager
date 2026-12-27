# Speed: before and after Stage 6

Everything here was measured on one Windows 11 computer on 28 December 2026, with the production build, demo data and Lighthouse 13 for phones. Each number is the middle one of three runs. "Before" is the code of Stage 5 (commit `0dc96b2`).

LCP is when the main content is visible. CLS is how much the page jumps. TBT is how long the page is too busy to answer a touch. Lower is better for all three.

## Lighthouse, normal phone mode

Lighthouse loads the page fast and then estimates a slow phone.

| Page | Speed score | LCP (s) | CLS | TBT (ms) | Scripts (KB) | Everything (KB) |
| --- | --- | --- | --- | --- | --- | --- |
| Landing | 99 → 100 | 2.18 → 1.85 | 0.002 → 0.002 | 36 → 24 | 383 → 109 | 604 → 252 |
| Kitchen menu | 81 → 100 | 4.90 → 0.77 | 0.006 → 0.000 | 118 → 52 | 493 → 120 | 594 → 185 |
| Dashboard | 82 → 100 | 4.75 → 0.77 | 0.000 → 0.000 | 96 → 82 | 404 → 122 | 511 → 192 |
| Orders | 84 → 100 | 4.62 → 0.77 | 0.000 → 0.000 | 64 → 47 | 420 → 123 | 521 → 189 |
| Profit report | 74 → 90 | 6.98 → 0.77 | 0.007 → 0.001 | 166 → **430** | 810 → 217 | 909 → 282 |

**The 0.77 s is too good to be true.** It comes from how Lighthouse estimates. Read the next table for these four pages.

Accessibility is 100 on all five pages, before and after.

## Lighthouse with the slowness really applied

Here the network and the processor were really slowed down (1.6 Mbps, 150 ms delay, processor four times slower). The old and the new build were measured in turns, so that a busy computer affects both.

| Page | Speed score | LCP (s) | TBT (ms) |
| --- | --- | --- | --- |
| Landing | 88 → 92 | 2.74 → 2.76 | 263 → 148 |
| Kitchen menu | 61 → 81 | 8.18 → 3.86 | 201 → 126 |
| Dashboard | 60 → 77 | 8.27 → 4.47 | 184 → 87 |
| Orders | 63 → 77 | 8.92 → 4.44 | 130 → 106 |
| Profit report | 47 → 62 | 8.76 → 4.38 | 656 → 642 |

## Targets

| Target | Result |
| --- | --- |
| LCP 2.5 s or less | Met in the normal mode on all five pages. **Missed with real slowness**: landing 2.76 s, menu 3.86 s, private pages about 4.4 s |
| CLS 0.1 or less | Met: 0.002 at most |
| TBT 200 ms or less | Met on four pages. **Missed on the profit report: 430 ms** |
| Landing page scripts 150 KB or less | Met: 109 KB |
| Main photograph on a phone 120 KB or less | Met: 73 KB |
| Lighthouse accessibility 95 or more | Met: 100 |

Why two were missed:

- **Profit report.** Drawing the chart with Recharts is one piece of work of about 435 ms on a slow phone. The numbers are already on the screen by then, because the chart starts after them. A hand-made chart would be faster, but the PRD names Recharts.
- **Private pages with real slowness.** The page needs its scripts, then the login check and the data. On a connection of 1.6 Mbps the 185 KB alone need about one second. The time was halved. Building the pages on the server would help more, but that is a different architecture.

## What made the difference

| Change | Why |
| --- | --- |
| Every answer is compressed. Scripts and styles use a ready-made Brotli copy | Text is about 70% smaller |
| Shared code sits in four files instead of up to 39 small ones | A browser fetches only six at a time |
| The page, its layout and its first data are requested together | They used to wait for each other |
| The chart, the order form, and the owner and admin pages load only when needed | A customer never downloads owner pages |
| Dates and amounts are written by short functions of our own | The browser's formatter needs 50 ms to start on a slow phone |
| The heading font holds only the letters we use | 24 KB became 19 KB |

## On a slow phone

The same slowness, tried by a script in Chromium at 360 px.

| Action | Result |
| --- | --- |
| Scrolling the landing page | Middle frame 16.6 ms, worst 25 ms |
| Typing in the dish editor | Slowest answer to a key 64 ms |
| Typing in the order form | Slowest answer to a key 80 ms |
| Opening the kitchen menu | Usable after 2.07 s |
| Placing an order | Tracking page shown after 0.95 s |
| Jumping while the owner pages load | None |

## React Profiler

One redraw for each key or click, 25 to 37 ms with the processor slowed four times. No redraw when a refresh brings no news. So no `memo`, `useMemo` or `useCallback` was added (D99).

## Database

Tried with 20,119 orders in one database. The slowest API answer took 11 ms, so no index was added.

## Photographs and film

| Screen | Biryani photograph that is downloaded |
| --- | --- |
| 360 px phone | 1024 px wide, 73 KB |
| 768 px tablet, sharp screen | 143 KB |
| 1280 px computer | 34 KB |

There are two photographs, and both are sharp and well cropped at 360, 768 and 1280 px. Sources are in [IMAGE_CREDITS.md](IMAGE_CREDITS.md).

The film is 22 seconds long, has no sound and shows only demo data: 646 KB as MP4, 533 KB as WebM, 35 KB for the poster. Nothing of the film is downloaded before someone presses play. A browser test checks this.
