# The website on the internet

Address: **https://home-kitchen-manager-sable.vercel.app**

Everything runs on the free plan of [Vercel](https://vercel.com), called Hobby. It has two parts:

| Part | What it does |
| --- | --- |
| **The website** | Vercel sends the pages. Requests to `/api` and `/uploads` go to one small function, `api/index.js` |
| **The backend's computer** | A small Linux computer, which Vercel calls a "sandbox". It runs the same backend as at home, with the same database file and the folder of photos. It stands in Mumbai |

The function only passes the requests on. There is exactly one backend, so everybody sees the same orders and messages.

## Sleeping and waking

- When nobody visits for about 15 minutes, the computer saves all its files and sleeps. Sleeping costs none of the free hours.
- The next visit wakes it. That one visit takes about 5 seconds, all others are quick.
- Vercel lets it run for 45 minutes at a time. During a longer visit it restarts once, and the page connects again by itself.
- The last three saved copies are kept, so there is always an older one to go back to.

## Security

- The computer has its own address, but it answers only to our website, which sends a secret key with every request (`GATE_KEY`, see `backend/src/lib/gate.js`).
- The key is kept by Vercel, not in Git. `.vercel/` on your computer holds a login for your Vercel account, so Git ignores it. Never share that folder.
- The accounts on the internet have their own passwords. They are in `data/online/demo-credentials.txt` on the computer that made them. Git and Vercel never get that file.

## Bringing a new version

You need the [Vercel CLI](https://vercel.com/docs/cli) and to be logged in with `vercel login`. Run these in the project folder:

1. `vercel link` connects the folder to the project `home-kitchen-manager`. Needed once.
2. `vercel env pull .vercel/.env.production.local --environment=production` gets a login for the next 12 hours.
3. `npm run publish-backend` brings the backend. The data stays. A change of the tables is made by the backend itself when it starts, like at home.
4. `vercel deploy --prod` brings the pages.

For a completely new project, also make the key once with `vercel env add GATE_KEY production` (a long random text), and name the folder with the first data: `npm run publish-backend -- data/online`

## Honest limits

- The free plan has [monthly limits](https://vercel.com/docs/sandbox/pricing). For this computer it is 420 GB-hours, which is about 210 hours awake. A page that is left open keeps it awake, so close it after a demonstration. When a limit is reached, the website pauses until the next month. It costs nothing.
- Hobby is for personal projects such as this one, not for a business.
- "Forgot password" sends no email, because no mail server is set.
- Vercel ends every live connection after five minutes. The page connects again within seconds and loads what it missed.
- If this computer stopped by a failure of Vercel instead of going to sleep, the changes since its last sleep could be lost. Vercel does not describe that case.
