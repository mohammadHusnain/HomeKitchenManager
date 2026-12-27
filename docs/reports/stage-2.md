# Stage 2 report: design system

Date: 28 December 2026. Status: complete.

## What was built

| Part | Where |
| --- | --- |
| Project setup with npm workspaces and six commands | `package.json`, `frontend/`, `backend/` |
| Theme: every color, font, size, space, corner, shadow and duration | `frontend/src/styles/theme.css` |
| 30 components, including the price bar and six category pictures | `frontend/src/components/` |
| Public, owner and admin layouts | `frontend/src/layouts/` |
| Gallery for developers | `/dev/components` |
| Backend with one health check | `GET /api/health` |
| Costing formulas with tests T1 and T2, built early because the price bar needs them | `shared/costing.js` |
| Design rules | `DESIGN.md` |

## Checks run

| Check | Result |
| --- | --- |
| `npm run lint` | Pass |
| `npm test` | 10 of 10 pass: costing (8), no direct color or size in components, only `Money` writes rupees |
| `npm run build` | Pass. The gallery is not in the build |
| Development proxy: `/api/health` through port 5180 | Pass |
| axe on the gallery at 360 and 1280 px | 0 violations of any level |
| Sideways scrolling at 360, 768 and 1280 px | None, after one fix |
| Keyboard at 360 px: dialog, confirmation, drawer, tabs, theme picker, phone menu | Pass |
| 21st code check on 25 files | 1 finding, fixed |
| Price bar: biryani (Rs 230, 20, 15, 135) and a dish priced below cost | Correct in the screenshots |

## Problems found and fixed

1. The loss marker of the price bar made the whole page scroll sideways.
2. Number inputs had a focus ring that was too weak.
3. Table cards on phones had too much space, and their values did not reach the right edge.

## 21st.dev references

Looked at for structure only; no code was copied: [Steps](https://21st.dev/@adit-firdaus/components/steps), [Order Tracking](https://21st.dev/@emiralbayrak038/components/order-tracking), [Breakdown Stat Card](https://21st.dev/@dhxwhy/components/breakdown-stat-card), [Partition Bar](https://21st.dev/@8starlabs/components/partition-bar), [Sidebar](https://21st.dev/@wensity/components/sidebar).

## Known problems

- The internet connection of this computer is slow, so installing took several tries. The project itself is not affected.

## Notes for Stage 3

- `App.jsx` shows one placeholder line for every address until the real pages arrive.
