# Home Kitchen Manager

A website for people who cook at home and sell their food. The cook enters dishes with their own photos, recipes and ingredient prices, and sees what each portion costs and earns. They plan a weekly menu, send customers one link, and answer the orders that come in. A report shows the profit of every week.

This is a final year project. It runs on one computer. It never takes real payments, and all demo data is fictional.

Each city has one **rider**. When a kitchen has food ready, the rider of that city is asked, brings it, and the customer follows them on the map. How this works is in [RIDERS.md](docs/RIDERS.md).

Customers can order as a guest with the link of a kitchen. Or they make an account and use the **customer portal**: all kitchens in one menu, one cart, live tracking, and messages with any cook, before or after an order, and the support team.

## What you need

- Node.js 24 or newer (`node --version` shows yours). Get it from [nodejs.org](https://nodejs.org).
- An internet connection for the first step only.

Nothing else. The database is a file, and Node.js can already read it.

## Start it

Open a terminal in this folder and run these commands one after another:

```
npm install
npm run build
npm run demo-data
npm start
```

Then open <http://localhost:3000>. Press Ctrl+C in the terminal to stop.

The next time, `npm start` is enough.

## Demo accounts

The quickest way is `npm run demo`. It opens the website with example data on <http://localhost:3001>. Its data and passwords are in `data/demo-shahkot`, apart from your real data. For a fresh set, stop it, delete that folder and run it again.

`npm run demo-data` makes four kitchens with dishes, menus and four weeks of orders, and one customer. It also makes new passwords and writes them to `data/demo-credentials.txt`.

| Who | Email | Good to show |
| --- | --- | --- |
| Ayesha, Free plan | `ayesha@example.com` | One dish loses money, one is sold out, four orders wait for an answer |
| Bilal, Pro plan | `bilal@example.com` | The report can be downloaded as a spreadsheet |
| Sadia, Free plan | `sadia@example.com` | A kitchen in Faisalabad |
| Rabia, Free plan | `rabia@example.com` | A kitchen in Lahore |
| Hina, customer | `hina@example.com` | The customer portal, with old orders, one that is cooking and two conversations |
| Riders | `rider.shahkot@homekitchen.test`, `rider.faisalabad@homekitchen.test`, `rider.lahore@homekitchen.test` | Accept and deliver orders of their own city, with map and messages |
| Admin | `admin@homekitchen.test` | All kitchens, riders and deliveries, the messages from the contact form, and the support conversations |

The menu that customers see is at <http://localhost:3000/k/ayeshas-kitchen>.

The demo data is made around today's date. To get a fresh set, for example on the morning of a presentation, stop the website, delete the folder `data`, and run `npm run demo-data` again. **This deletes every account, dish and order.** The command refuses to run when a kitchen already exists, so it can never overwrite real work.

The server makes the three rider accounts by itself, also in a database that is in use. Everybody uses the same login page.

### A kitchen in every area

`npm run sample-kitchens` puts one fictional kitchen with three dishes, prices and a menu into each of the 75 areas of Shahkot, Faisalabad and Lahore. It only adds, so it also works in a database that is in use, and running it again changes nothing.

Every kitchen can log in as a kitchen manager. The email is the area and the city, such as `chak-44-rb.shahkot@example.com` or `gulberg.lahore@example.com`. All of them have the same password. It is in `data/demo-credentials.txt`.

The menus of demo and sample kitchens renew themselves while the website runs, so there is always something to order for the next seven days. An order for a day closes the evening before, at 21:00 in the sample kitchens.

## Change the code

```
npm run dev
```

This starts the backend and the frontend together. Open <http://localhost:5180>. The page updates by itself when you save a file.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts both parts for working on the code |
| `npm run build` | Builds the frontend into `frontend/dist`. `npm start` serves that folder |
| `npm run lint` | Finds mistakes in the code without running it |
| `npm test` | Checks the calculations and every API address |
| `npx playwright install chromium` | Downloads the test browser. Needed once, before the next command |
| `npm run test:e2e` | Builds the website and uses it like a person, on a computer screen and a phone screen |
| `npm run test:browsers -- --project tablet --project edge-computer` | The same on a tablet screen and in Microsoft Edge. Firefox and WebKit are prepared too, see [TEST_REPORT.md](docs/TEST_REPORT.md) |

The tests make their own temporary databases. They never touch the folder `data`.

## Where things are

| Folder | Contents |
| --- | --- |
| `frontend/` | The pages, made with React and Tailwind CSS |
| `backend/` | The server, made with Express, and the SQLite database |
| `shared/` | Rules that both sides use: costing, dates and form checks |
| `api/`, `hosting/` | The website on the internet: see [DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| `tests/` | `unit`, `api` and `e2e` (whole journeys in a browser) |
| `docs/` | The plan, the decisions, the reports and the learning notes |
| `data/` | The database, the secrets, the demo passwords and the saved emails. Git ignores it. Never share it |

Good places to start reading: [ARCHITECTURE.md](docs/ARCHITECTURE.md), [VIVA.md](docs/VIVA.md) and [DECISIONS.md](docs/DECISIONS.md).

## Settings

Everything works without settings. These exist for special cases:

| Name | Normal value | Meaning |
| --- | --- | --- |
| `PORT` | 3000 | The port of the website |
| `DATA_DIR` | `data` in this folder | Where the database and the secrets are kept |
| `SITE_HTTPS` | not set | Set it to `true` behind HTTPS. The login cookie then travels only over HTTPS |
| `VITE_SITE_URL` | not set | The public address, set before `npm run build`. Shared links then show a picture |

In PowerShell, set one like this before the command: `$env:PORT = 3001`

### Real emails and the login with Google

Both are off until you set them up. Copy `.env.example` to `.env`, fill in the lines, and start the website again. Git ignores `.env`. **Never share it.**

| Name | Meaning |
| --- | --- |
| `SITE_URL` | The address of the website. Links in emails start with it |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Your mail account. For Gmail, make an "app password". Do not use your normal password |
| `EMAIL_CONFIRMATION` | Off without this line. With `true`, new customers must open a link in an email before their first login. Turn it on before real people use the website |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google Cloud Console, an "OAuth client ID" of the type "Web application" |

- **Without mail settings**, every email is saved as a text file in `data/outbox`. To choose a new password, or to confirm an email, open the newest file there and copy the link into the browser.
- **Without Google settings**, the Google button is not shown.
- In the Google Cloud Console, add this "Authorized redirect URI": your `SITE_URL`, then `/api/auth/google/callback`. For example `http://localhost:3000/api/auth/google/callback`.

## Common problems

| What you see | What to do |
| --- | --- |
| `Port 3000 is already in use` | The website already runs in another terminal. Close that one, or choose another port with `PORT` |
| `Unsupported engine`, or an error about `node:sqlite` | Your Node.js is too old. Install version 24 or newer |
| The browser shows only `Cannot GET /` | The pages are not built yet. Run `npm run build`, then `npm start` |
| `npm` is not allowed to run scripts in PowerShell | Use `npm.cmd` in place of `npm`, or use the Command Prompt |
| "Too many attempts" when logging in | After 10 wrong passwords, wait 15 minutes. Restarting the website also resets this |
| You forgot a password | Press "Forgot your password?" on the login page. For demo accounts, look in `data/demo-credentials.txt` |
| The email with the link does not arrive | Without mail settings it is a file in `data/outbox`. See "Real emails" above |
| An error about `ws`, `nodemailer` or `leaflet` after an update | Run `npm install` once. The portal and the map need these packages |
| The rider's place is not shown | Browsers give the place only on an address with `https`, or on `localhost`. A phone that opens the website of your computer over WiFi gets none. See the end of [RIDERS.md](docs/RIDERS.md) |
| The reports of the demo kitchen are empty | The demo data is older than four weeks. Make a fresh set, as described above |

## Credits

The website also runs on the internet: https://home-kitchen-manager-sable.vercel.app. How, and how to bring a new version, is in [DEPLOYMENT.md](docs/DEPLOYMENT.md).

The photographs are listed with their licenses in [IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md). The code was written with the help of AI tools, as described in [AI_USE.md](docs/AI_USE.md).
