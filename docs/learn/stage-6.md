# Stage 6: what to understand

**Measure, change one thing, measure again.** Two guesses in this stage were wrong. A font that was announced early made the page slower, because it took bandwidth from the scripts. The date formats were blamed for a slow start, but the first one of any kind was slow. Only measuring showed this.

**What makes a page slow on a phone.** Three things add up:

1. Size: how many kilobytes must arrive.
2. Trips: each file that is discovered late waits for one more journey to the server and back.
3. Work: the processor has to run the JavaScript.

**Size.** Text is compressed. `npm run build` also saves a `.br` copy of each script, made once with the strongest setting. `backend/src/frontend.js` sends that copy.

**Trips.** The browser fetches six files at a time. `vite.config.js` therefore joins shared code into four files. `lazy-pages.js` starts the page, its layout and its first request for data together. Before, each one waited for the one before it.

**Work.** The browser's date and number formatters took 50 ms to start on a slow phone. `lib/dates.js` and `lib/money.js` now do it with a few lines. A test compares every result with the browser's own.

**Built files are kept for a year.** Their names contain a code made from their content, such as `parts-y-hn8EDh.js`. New content gives a new name, so nobody sees an old version. HTML pages and private answers are never kept.

**The photographs.** Each exists in three widths and three formats. The browser picks one with `srcset` and `sizes`. A phone downloads 73 KB, not the 143 KB version.

**Why opacity and transform.** The graphics card can change these two without calculating the page again. Changing `width` or `top` would move everything around it in every frame.

**Reduced motion.** Some people get dizzy from movement and switch it off in their system. One rule in `index.css` then removes all of it.

**A name can have two meanings.** The class `bottom-bar` was ours. Tailwind also read it as "distance from the bottom: size *bar*", so the bar floated 28 px too high. It is now `phone-bar`, and a test measures where the bar is.

## Questions to practice

1. Why is a small file sometimes slower than a big one?
2. Why does the dashboard not use `memo`?
3. What would happen if `index.html` were also kept for a year?
4. Where is the film loaded, and why only there?
5. Why does the report show its numbers before its chart?
