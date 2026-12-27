# Stage 2 in simple words

## What was built

The building blocks of the website: colors, letters, buttons, forms, tables and the price bar. Like buying the pots and pans before cooking.

Start it with `npm run dev`, then open `http://localhost:5180/dev/components` to see every block.

## How it works

- **One theme file.** `theme.css` gives each color a name, such as `coriander`. A button says "use coriander", not "use #2F6F4E". Change the value once and the whole site changes.
- **A component** is a piece of the page with its own file. `Button.jsx` is the only button in the project.
- **The price bar** gets a price and three costs. It works out the profit and draws each part as wide as its share of the price. Rs 100 of Rs 400 is a quarter of the bar.
- **Two programs run together.** Vite shows the frontend on port 5180. Express runs the backend on port 3000. Vite passes every address that starts with `/api` to Express.

## Five viva questions

1. **What is a component?** A reusable piece of the page. I write it once and use it on many pages.
2. **Why is money saved in paisa?** Computers make tiny mistakes with decimals: 0.1 + 0.2 is not exactly 0.3. Whole paisa never drift.
3. **What happens to a table on a phone?** CSS turns each row into a small card, with the column name before every value. The page never scrolls sideways.
4. **How does the price bar work for a color-blind person?** Every part also has a written name and amount below the bar.
5. **Why `npm run dev` and `npm run build`?** `dev` is for working: changes appear at once. `build` makes small, fast files for real visitors.

## One small change to try

Open `frontend/src/styles/theme.css`, find `--color-coriander` and change its value to `#1F6A73`. Save and look at the gallery: every "profit" becomes teal. Then change it back.
