# Stage 3 in simple words

## What was built

The public website: the pages a visitor sees before signing up. The landing page has a small calculator that shows how the profit changes with the price.

## How it works

- **The calculator** keeps three texts in React state. Each time one changes, React draws the result again. The sum itself is in `shared/costing.js`, the same file the backend uses.
- **Photographs** exist in three sizes. The browser picks the one that fits the screen, so a phone downloads 35 KB and not 260 KB.
- **Reveal** uses an IntersectionObserver. The browser tells us when a section comes into view, and we add a mark that starts the fade.
- **Prerendering:** the build writes the public pages as ready HTML. The visitor can read them before JavaScript arrives.

## Five viva questions

1. **Why does the page still work without JavaScript?** The text is already in the HTML file. Only the calculator and the sample menu need JavaScript.
2. **How do you know that you may use the photos?** Both are CC0. The source page, photographer and date are in `docs/IMAGE_CREDITS.md`.
3. **What is an IntersectionObserver?** A browser tool that reports when an element becomes visible. It is lighter than checking the scroll position all the time.
4. **What does "reduced motion" mean?** Some people feel ill from movement and switch it off in their device. The website then shows everything without movement.
5. **Where is the profit formula?** In one file, `shared/costing.js`. The page and the backend cannot disagree.

## One small change to try

Open `frontend/src/pages/landing/CostDemo.jsx` and change `price: '400'` to `price: '450'`. The calculator now starts with Rs 185 profit. Change it back afterwards, because a test expects Rs 135.
