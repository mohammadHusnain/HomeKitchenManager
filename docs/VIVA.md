# Viva guide

Read this with the code open next to it. Every answer names the file, so you can show it.

## The project in one minute

Many people cook at home and sell their food. They take orders in chats, and they guess their prices. Often they do not know if a dish earns money.

Home Kitchen Manager does three things:

1. It calculates what one portion really costs, and what it earns.
2. It gives the cook one link with the weekly menu. Customers order there without an account.
3. It counts the profit of every week, from delivered orders only.

Customers who like can also make an account. Then they order from all kitchens with one cart, follow every order live, and write with the cook.

## The example to know by heart

Chicken biryani, 10 portions from one pot:

| Step | Sum | Result |
| --- | --- | --- |
| Ingredients for the pot | 1,300 + 525 + 165 + 200 + 110 | Rs 2,300 |
| Ingredients for one portion | 2,300 ÷ 10 | Rs 230 |
| Add packaging and gas | 230 + 20 + 15 | Rs 265 cost |
| Sold for Rs 400 | 400 − 265 | Rs 135 profit |
| Margin | 135 ÷ 400 | 33.75% |
| Price for a 40% margin | 265 ÷ (1 − 0.40) = 441.67, rounded up to the next Rs 10 | Rs 450 |

The code is in `shared/costing.js`. The test is in `tests/unit/costing.test.js`.

## Each part, in simple words

| Part | What it does | Where |
| --- | --- | --- |
| Pages | What people see. Made with React | `frontend/src/pages/` |
| Components | Parts that many pages use, such as Button and PriceBar | `frontend/src/components/` |
| Colors and sizes | One file with every color, size and space | `frontend/src/styles/theme.css` |
| Talking to the backend | All requests go through one function | `frontend/src/lib/api.js`, `queries.js` |
| Routes | Receive a request and check the form values | `backend/src/routes/` |
| Services | The business rules, such as closing time and portions | `backend/src/services/` |
| Database files | The only place with SQL | `backend/src/db/` |
| Live connection | Tells open pages about new messages and orders at once | `backend/src/live/`, `frontend/src/lib/live.js` |
| Middleware | Runs before the routes: login check, limits, errors | `backend/src/middleware/` |
| Shared rules | Costing, dates, form checks, order steps, plans | `shared/` |
| Tests | Programs that check the other programs | `tests/` |

**The path of one click.** The page calls the backend. The route checks the values. The service applies the rules. The database file saves. The answer goes back, and the page shows it.

## The five-minute demo

**Before you start.** Stop the website. Delete the folder `data`. Then run `npm run demo-data` and `npm start`. Log in as Ayesha in one window. Open a private window for the customer. The passwords are in `data/demo-credentials.txt`. Do not show this file on the projector.

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Open the front page and scroll to the dishes. They come from the backend. Then change the selling price in the calculator to 200 | "Home cooks guess their prices. Here the cook sees at once that Rs 200 loses money." |
| 0:40 | Log in as Ayesha. Open **Dishes** | "Every dish shows where the money goes. Masala chai sells for Rs 50 but costs Rs 61.20. The cook did not know." |
| 1:20 | Open **Chicken biryani**. Type 40 as the margin and press **Suggest a price** | "The cost is Rs 265. For a 40% margin the website suggests Rs 450. It is only advice, so I leave the page without saving." |
| 2:00 | Open **Weekly menu**. Go two weeks forward and press **Copy last week** | "Planning a week takes one click. I limit the portions, so I cannot sell more than I can cook." |
| 2:30 | Private window: open the menu link. Choose a day that is still open, 2 biryani, and order | "The customer needs no account. They get a private link to follow the order." |
| 3:20 | Back to **Orders**. The order appears by itself. Press **Accept**, then **Start cooking** | "The backend tells the page at once. The customer's page changes too." |
| 4:00 | Open **Profit report** and go to last week | "Only delivered orders count. Masala chai is red, because it lost money." |
| 4:40 | Return to the front page | "This is a student project on one computer. A public launch would also need hosting, backups and real payments." |

**With more time, show the customer portal.** Log in as Hina in the private window and open one of her orders. Press **Write to the kitchen** and write something. In Ayesha's window, open **Messages**. The message is already there. Answer it, and watch "Sent" change to "Read".

**To show a delivery.** Log in as `rider.shahkot@homekitchen.test` in a third window and press **Available**. In Ayesha's window press **Mark ready** on Hina's order. The rider is asked at once. Accept it, allow the location, and show Hina's window: the rider is on the map.

**If something fails:** play the film on the front page. It tells the same story in 12 seconds.

## 62 questions and answers

### The idea

**1. What problem does it solve?**
Home cooks do not know their real cost. They also lose orders in chats. The website calculates the cost, collects the orders and counts the profit.

**2. Who uses it?**
Three kinds of people. The owner runs a kitchen. The customer orders, with a link or with an account. The admin can switch a kitchen off and answers support messages.

**3. Why not a food delivery app?**
Those apps bring customers and take a share. This one is for a cook who already has customers, and needs planning and costing.

**4. What did you leave out, and why?**
Real payments and delivery drivers. They need outside services, and they are not needed to show the main idea.

**5. What is the Pro plan?**
A demonstration. Free allows 10 active dishes and 50 orders a month. Pro has no limits, and has a spreadsheet download. Nobody pays.

### Costing

**6. How do you calculate the cost of a portion?**
Add up the ingredients of the pot. Divide by the portions. Add packaging and other costs. See `dishCosting` in `shared/costing.js`.

**7. What is the difference between margin and markup?**
Margin is profit divided by the price. Markup is profit divided by the cost. Biryani has a margin of 33.75%. Its markup would be about 51%.

**8. Why is money saved as whole paisa?**
Computers cannot store some decimals exactly. For example, 0.1 + 0.2 gives 0.30000000000000004. Whole numbers have no such problem. Only the page turns paisa into rupees.

**9. Why is the suggested price rounded up?**
Rounding down would give a smaller margin than the cook asked for.

**10. Can the cook sell at a loss?**
Yes. The website warns, but the cook decides. A cheap side dish may bring customers.

**11. What happens to old orders when chicken becomes more expensive?**
Nothing. Each order keeps its own price and cost. Only new orders use the new cost. The columns are `saved_price_paisa` and `saved_cost_paisa`.

### Ordering

**12. What happens when a customer orders?**
The backend checks five things. Is the kitchen on? Is the plan limit free? Is the day still open? Is the dish on that day's menu? Are there enough portions? Then it saves the order. See `placeOrder` in `backend/src/services/ordering.js`.

**13. Two customers want the last portion at the same moment. What happens?**
One gets it. The other sees "This dish is sold out". Checking and saving are one transaction, which starts with `BEGIN IMMEDIATE`. That means only one can write at a time.

**14. How do you know that it works?**
There is a test with two server programs that share one database. They order the last portion at the same time. Exactly one succeeds. It is in `tests/api/server.test.js`.

**15. What is a transaction?**
Several steps that happen completely or not at all. If saving the second dish fails, the first one is removed too.

**16. Can a customer change the price?**
No. The browser sends only the dish and the number of portions. The backend reads the price from the database.

**17. When do orders close?**
At the kitchen's closing time on the evening before. An order for Monday must arrive on Sunday. Exactly at the closing time is too late.

**18. How does a customer follow an order without an account?**
They get a link with a random code of 24 characters. Nobody can guess it. After 20 wrong codes in 15 minutes, the website refuses more.

**19. When can an order be cancelled?**
The customer can cancel while it is new. The owner can reject a new order, or cancel an accepted one. Once cooking starts, nobody can.

**20. Why can the owner not move an order from New to Delivered?**
`shared/order-status.js` lists the allowed next steps. The backend refuses all others. So the customer always sees a true story.

### Database

**21. Why SQLite?**
It is one file. Nothing has to be installed, and it is fast enough for many small kitchens. A big website with several servers would need PostgreSQL.

**22. Which tables are there?**
Seventeen. Nine are for the kitchens: users, kitchens, ingredients, dishes, recipe_items, menu_items, orders, order_items and contact_messages. Eight came with the customer portal: sessions, email_tokens, customer_addresses, cart_items, order_status_history, conversations, chat_messages and notifications.

**23. What is a foreign key?**
A column that points to a row in another table. The database refuses an order for a kitchen that does not exist.

**24. Why is the number of sold portions not saved?**
It is counted from the orders each time. A saved number could become wrong. When an order is cancelled, its portions are free again without extra code.

**25. What happens when a dish with old orders is deleted?**
It is hidden, not deleted, because old reports need it. A dish that was never on a menu is really deleted.

### Security

**26. How are passwords saved?**
Only as a bcrypt hash. It cannot be turned back into the password. It is slow on purpose, so guessing takes long.

**27. How does the login work?**
After a correct password, the browser gets a cookie with a long random text. The table `sessions` says which user it belongs to and when it ends. The table holds only a fingerprint of the text, so a stolen database opens no account. JavaScript cannot read the cookie. See `backend/src/middleware/session.js`.

**28. How do you stop one owner from seeing another kitchen?**
Every query contains the kitchen of the logged-in user. Another kitchen's order gives "not found". A test tries this for every address.

**29. Why "not found" and not "not allowed"?**
"Not allowed" would tell a stranger that the order exists.

**30. What is SQL injection, and how do you prevent it?**
Someone types SQL into a form, hoping that the database runs it. All values go in through `?`, so the database treats them as text.

**31. What is XSS?**
Someone types a script into a form, hoping that it runs for another person. React shows it as plain text. A security header also allows only our own scripts.

**32. What is CSRF?**
Another website sends a request with your cookie. Every change must come from our own address, or the backend refuses. See `same-origin.js`.

**33. How do you stop password guessing?**
After 10 wrong attempts in 15 minutes, that internet address must wait. The message never says whether the email exists.

**34. What is a weakness you know about?**
The live events only work inside one running program. With two servers, a message would be saved, but the other server would not tell its pages at once. They would see it after 15 seconds. A message service between the servers would fix that.

### Frontend

**35. Why React?**
The page is built from small parts that are used again. When a number changes, only that part is drawn again.

**36. Why is the form checked twice?**
In the browser for a quick answer, and in the backend for safety. Anyone can skip the browser. Both use the same rules from `shared/schemas.js`.

**37. How does a new order appear without loading the page?**
The backend tells the page through a WebSocket. The page then reads the orders again. If the connection is lost, the page asks every 15 seconds. Guests who follow an order have no login, so their page always asks.

**38. How did you make it fast?**
I measured first. Then: fewer and smaller files, photographs in the right size, and pages that load only their own code. The numbers are in [PERFORMANCE.md](PERFORMANCE.md).

**39. What did you do for people with a disability?**
Everything works with the keyboard. Every field has a label. A color never carries a meaning alone. Movement stops when the system asks for it.

### Customer portal

**40. What is a WebSocket?**
A connection that stays open, so the backend can speak first. With normal requests only the browser can start. Ours is at `/api/live`. See `backend/src/live/server.js`.

**41. How do you know who is on the other end of it?**
The browser sends the login cookie when it connects. Without a login the answer is 401. A page of another website gets 403. When someone logs out, their connection is closed.

**42. Can a customer read the messages of another one?**
No. For every message, the backend looks up who belongs to the conversation. Everybody else gets "not found". See `sideOf` in `backend/src/services/conversations.js`.

**43. What happens to a message when the connection is lost?**
The page sends it through the normal API. If that fails too, the message stays on the page with "Try again". Every message has its own number, so it is saved only once.

**44. How do you know that an email address is real?**
We check its form and whether its domain can receive mail. That does not prove that it belongs to the person. For that proof there is a setting, `EMAIL_CONFIRMATION=true`: we send a link, and the account works only after the link was opened. The link has a random code, works once and ends after 24 hours. The setting is off for now, because the website has no mail account yet.

**45. How does the login with Google work?**
Our page sends the person to Google. Google sends back a code. The backend changes the code into a signed note and checks the signature. So the password of Google never reaches us. See `backend/src/services/google.js`.

**46. Why can Google not open an owner's account?**
An owner never confirmed the email. Someone else could own that address. So owners always need their password.

**47. Why does one cart become several orders?**
Every kitchen cooks and delivers by itself. The customer presses once. The backend makes one order for each kitchen and day, all in one transaction.

**48. The price changes while the customer is at the checkout. What happens?**
The page sends the total that the customer saw. The backend compares it with its own total. If they differ, nothing is ordered and the new total is shown.

**49. How do the customer and the cook see the same status?**
There is only one row for the order. Every step is also written into `order_status_history` with its time.

**50. What happens to an old database?**
When the backend starts, it saves a copy and then changes the tables. If something fails, the old file stays as it was. See `backend/src/db/upgrade.js`.

**51. Can the admin read everything?**
No. The admin reads support messages only. What a customer writes to a cook stays between them.

**52. How does a photo get from the cook's phone to the menu?**
The page draws it smaller and sends it. The backend checks the first bytes, gives it a new name and saves it in `data/uploads`. The dish keeps only the name. See `backend/src/services/photos.js`.

**53. Someone uploads a harmful file and calls it photo.jpg. What happens?**
The backend does not trust the name. The first bytes must be those of a JPG, PNG or WebP. The browser is also told never to guess another type.

**54. Can a customer negotiate a price?**
They can ask the cook in a conversation. The website does not change a price by itself. If the cook agrees, they change the price of the dish, and the customer then orders at the new price.

**55. How do you keep the number of requests small?**
Each page asks only for what it shows. The numbers in the menu are one small request. While the live connection is open, nothing is asked on a timer. A test counts the requests of every page.

### Riders

**56. Who decides which rider gets an order?**
The backend. It takes the city of the customer's address and asks the one rider of that city, if they are available and have room. If not, the order waits and says why. See `problemOf` in `backend/src/services/deliveries.js`.

**57. Two kitchens press "ready" at the same moment, and the rider has room for one. What happens?**
Each press is one transaction, so the database handles them one after the other. The first is given to the rider. The second sees a full bag and waits.

**58. How does the customer see the rider on the map?**
The rider's browser reads the GPS and sends the place to the backend. The backend looks up who waits for this rider and tells only them. The place is deleted when the last delivery is over.

**59. Can a rider be followed in their free time?**
No. Without an accepted delivery the page does not ask the GPS, and the backend would refuse the place.

**60. How do you make sure that nobody skips a step?**
All allowed steps are in one table in `shared/delivery.js`. The pages use it to show buttons, and the backend uses it to refuse everything else. A test tries every step that is not in the table.

**61. Why is the arrival time so rough?**
We know only the straight distance and no roads. So the page shows a span of minutes, says that it is a guess, and shows nothing when the place is old.

### Working method

**62. Did you use AI?**
Yes. See [AI_USE.md](AI_USE.md). Say honestly what it did and what you did. Then show a part that you changed yourself, and explain it.

## Small changes to practice

Do at least one per stage and explain it. Run `npm test` after each one.

| Stage | Change | Where |
| --- | --- | --- |
| 1 | Explain one decision in your own words, and say when you would decide differently | `docs/DECISIONS.md` |
| 2 | Change the corner size of all cards | `frontend/src/styles/theme.css` |
| 3 | Add a question to the FAQ | `frontend/src/pages/Contact.jsx` |
| 4 | Change the text of an empty page | any page in `frontend/src/pages/owner/` |
| 5 | Change the Free plan to 12 dishes. See which tests fail, and why | `shared/plans.js` |
| 6 | Change how long a menu takes to fade in | `frontend/src/styles/theme.css` |
| 7 | Write one new test for `suggestedPrice` | `tests/unit/costing.test.js` |
