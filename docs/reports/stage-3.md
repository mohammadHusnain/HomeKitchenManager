# Stage 3 report: public website

Date: 28 December 2026. Status: complete.

## What was built

| Part | Where |
| --- | --- |
| Landing page with seven sections, each with its own layout | `frontend/src/pages/Landing.jsx`, `pages/landing/` |
| How it works, Pricing, Contact and questions, Not found | `frontend/src/pages/` |
| Two licensed photographs in three sizes and three formats | `frontend/src/photos/`, `docs/IMAGE_CREDITS.md` |
| Cursor trail, one reveal per section | `CursorTrail.jsx`, `Reveal.jsx` |
| One API client and one form helper, reused by all later forms | `lib/api.js`, `lib/useForm.js` |
| Public pages written as HTML during the build | `prerender.jsx`, `scripts/prerender.js` |
| Titles, descriptions, sharing picture, skip link | `PageHead.jsx`, `public/share.jpg` |

The outline is in `docs/LANDING_OUTLINE.md`.

## Checks run

| Check | Result |
| --- | --- |
| `npm run lint`, `npm test` (10), `npm run build` | Pass |
| Browser tests on a computer (1280 × 800) and a phone (360 × 740) | 23 pass, 1 skipped: the cursor trail is off on phones |
| axe on the four pages and the not-found page, both sizes | 0 violations |
| Headline, sentence and button visible without scrolling, both sizes | Pass |
| Cost demo: Rs 135 and 33.75%, a changed price, a loss, a wrong entry | Pass |
| Text readable with JavaScript switched off | Pass |
| Cursor trail: at most six pictures, none with reduced motion | Pass |
| Screenshots at 360, 768, 1280 and 1920 px | Taken and looked at |
| Browser | Chromium only. Firefox and WebKit: not run yet, see Stage 7 |

## Problems found and fixed

1. The sample menu gave a list the wrong role for screen readers.
2. The portion buttons were wider than their card on phones.
3. A plan with three days left an empty block at the right.
4. "Rs" and its number could break over two lines.

## Reviews

- **Hallmark:** used for direction only. Its photo library had no South Asian home cooking.
- **Unslop, polish mode:** two headlines lost their full stops, and a closing line that could not be proven was replaced. Rejected: lighter headings and one accent color, because `DESIGN.md` decides both.
- **Could this page belong to another product?** No. The price bar, the biryani numbers and the working menu would have to go.

## Known problems

- The contact form says "not available yet" until Stage 5.
- "Start free" and "Log in" open the not-found page until Stage 4.
- An unknown address shows the not-found page, but the server answers it with status 200.

## Notes for Stage 4

- `MenuDish`, `useForm`, `api` and `shared/schemas.js` are ready to reuse.
