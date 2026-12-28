# Home Kitchen Manager

A website for people who cook at home and sell their food. The cook enters recipes and ingredient prices, and sees what each portion costs and earns. They plan a weekly menu, send customers one link, and answer the orders that come in. A report shows the profit of every week.

This is a final year project. It runs on one computer. It never takes real payments, and all demo data is fictional.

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

`npm run demo-data` makes two kitchens with dishes, menus and four weeks of orders. It also makes new passwords and writes them to `data/demo-credentials.txt`.

| Who | Email | Good to show |
| --- | --- | --- |
| Ayesha, Free plan | `ayesha@example.com` | One dish loses money, one is sold out, four orders wait for an answer |
| Bilal, Pro plan | `bilal@example.com` | The report can be downloaded as a spreadsheet |
| Admin | `admin@homekitchen.test` | All kitchens, and the messages from the contact form |

The menu that customers see is at <http://localhost:3000/k/ayeshas-kitchen>.

The demo data is made around today's date. To get a fresh set, for example on the morning of a presentation, stop the website, delete the folder `data`, and run `npm run demo-data` again. **This deletes every account, dish and order.** The command refuses to run when a kitchen already exists, so it can never overwrite real work.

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
| `tests/` | `unit`, `api` and `e2e` (whole journeys in a browser) |
| `docs/` | The plan, the decisions, the reports and the learning notes |
| `data/` | The database, the login secret and the demo passwords. Git ignores it. Never share it |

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

## Common problems

| What you see | What to do |
| --- | --- |
| `Port 3000 is already in use` | The website already runs in another terminal. Close that one, or choose another port with `PORT` |
| `Unsupported engine`, or an error about `node:sqlite` | Your Node.js is too old. Install version 24 or newer |
| The browser shows only `Cannot GET /` | The pages are not built yet. Run `npm run build`, then `npm start` |
| `npm` is not allowed to run scripts in PowerShell | Use `npm.cmd` in place of `npm`, or use the Command Prompt |
| "Too many attempts" when logging in | After 10 wrong passwords, wait 15 minutes. Restarting the website also resets this |
| You forgot a password | There is no reset by email. For demo accounts, look in `data/demo-credentials.txt` |
| The reports of the demo kitchen are empty | The demo data is older than four weeks. Make a fresh set, as described above |

## Credits

The photographs are listed with their licenses in [IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md). The code was written with the help of AI tools, as described in [AI_USE.md](docs/AI_USE.md).
