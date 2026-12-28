# Stage 7 report: testing, security and final verification

**Verdict: Ready with known issues.** Everything is in [TEST_REPORT.md](../TEST_REPORT.md): each test with its real result, ten repaired problems, what was not run, and eight open issues.

## The steps of the prompt

| Step | Result |
| --- | --- |
| 1. Clean copy | Installs and starts by following only the README. A fresh `git clone` passes too |
| 2. Test plan | TEST_REPORT.md |
| 3. Functions and edges | T1 to T12, X1 to X12, 18 pages, 4 journeys, 19 edges |
| 4. Every API | 38 operations as visitor, owner, other owner and admin. All match the permission table |
| 5. Security | 21 attacks and checks. No critical problem |
| 6. Access and devices | axe, keyboard, 200% zoom, reduced motion, Chromium and Edge. Firefox, WebKit, a real phone and a screen reader were **not run** |
| 7. Problems | 2 high, 4 medium, 4 low. All repaired |
| 8. Everything again | After the last change: lint, 235 tests, build, 354 browser tests, `npm audit`, Lighthouse |
| 9. Documents | README, diagrams (database, use cases, order flow), VIVA, AI_USE, checklist in section 14 of the blueprint |
| 10. Verdict | Above |

## The two high problems

| Problem | Repair |
| --- | --- |
| On a slow phone, impatient presses placed the same order several times | A form stays busy until the next page is on the screen (D102) |
| On a slow connection the contact form lost the message and wrote it into the address | The form waits for its script (D103) |

## For the student

These points of the checklist are still open, and only the student can close them: explaining the code without notes, one own change per stage, the supervisor's approval, and the university's rules for declaring AI.
