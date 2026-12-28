# Stage 6 report: motion, images and performance

The four data pages show their content in about half the time on a really slow phone. The landing page downloads 252 KB instead of 604 KB.

All measurements are in [PERFORMANCE.md](../PERFORMANCE.md).

## The steps of the prompt

| Step | Result |
| --- | --- |
| 1. Measure first | Five pages, three runs each |
| 2. Fix the largest causes | Compression, fewer files, requests that start together, chart and forms on demand |
| 3. Images | Two photographs. A phone gets 73 KB |
| 4. Motion | Compared with the table. Two effects that were not in it were removed (D100) |
| 5. Product film | 22 seconds of the real website, recorded by `frontend/scripts/record-film.js` |
| 6. Slow phone | Scrolling, typing and ordering were tried. Nothing jumps |
| 7. Final visual check | All 18 pages at 360 and 1280 px |
| 8. Measure again | Two methods, because the first one is too kind to four pages |

## Targets that were missed

| Target | Measured | Reason |
| --- | --- | --- |
| TBT 200 ms on the profit report | 141 to 430 ms, and about 700 ms with real slowness | Recharts draws the chart in one piece. The numbers are visible before it starts |
| LCP 2.5 s when the slowness is really applied | 2.7 to 4.5 s | Login check and data come after the scripts. In Lighthouse's normal mode the pages need 2.5 s or less, only Orders needs 2.58 s |

## Problems found and fixed

| Problem | Found by | Fix |
| --- | --- | --- |
| "Rs 2,660.12" ran into "Rs 8,050" on the report | Looking at the pages | Numbers in a row move to the next line (`StatRow`) |
| A large profit ran into the price bar in the dish list at 1024 px | Photographs with long names | The row has two layouts. A new test tries the highest amounts |
| The play button covered the numbers of the film | Looking at the page | It has its own strip |
| A chart line touched the name of a dish on phones | Looking at the page | The name has an outline in the background color |
| A date could break between day and month | Looking at the pages | They are joined by a space that never breaks |
| Starting without a build showed an empty page | Following the README | The server explains what to do |

Every browser test now also checks that no words run out of any box around them.

## Checks run

| Check | Result |
| --- | --- |
| Lint | No errors |
| `npm test` | 234 pass |
| Browser tests on Chromium, 1280 and 360 px | 136 pass, 2 skipped on purpose (cursor trail on a phone, side menu test on a computer) |
| `npm audit` | 0 known problems |

The tests include the first ones of Stage 7, because they were written before this stage was closed.
