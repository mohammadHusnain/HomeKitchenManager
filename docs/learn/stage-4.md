# Stage 4: what to understand

**How a page gets its data.** A page calls a hook from `lib/queries.js`, such as `useDishes()`. The hook asks `lib/api.js`, the only file that talks to the backend. TanStack Query keeps the answer in a cache under a name (`['dishes']`), so opening the page again is instant.

**What happens after a change.** `useAction` sends the change and then marks the affected names as old, so only those load again. The list is the `affected` object in `queries.js`. Example: a new ingredient price refreshes ingredients and dishes, because dish costs depend on it.

**One form rule, two places.** `shared/schemas.js` holds the rules. The page checks them for quick help. The backend checks the same rules again, because anyone can send a request without our page.

**Protecting a page is not security.** `RequireRole` sends visitors to the login page. A clever visitor can change the page in the browser. The real protection is in the backend, which checks every request.

**Text and numbers.** Inputs hold text, because people type "1.5" one key at a time. `toRequest` turns text into paisa and numbers just before sending.

## Questions to practice

1. Where would you change the text "Add your first ingredient"?
2. What refreshes after an order is accepted, and why the dashboard too?
3. Why does the login message not say which part was wrong?
4. What does `QueryView` save us from writing on every page?
