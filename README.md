# SAMIS Draft AI — self-hosted version

This is the same drafting app you've been using, repackaged to run on your own
hosting instead of inside Claude. To make that possible, two things changed
under the hood (nothing about how it looks or works for you):

1. **AI drafting now calls your own Anthropic API key** through a small
   backend server included here (`server.js`), instead of Claude's built-in
   drafting engine. This means **generating drafts and running Contract
   Review will cost you money per request**, billed by Anthropic to your own
   account — there is no free tier for this once self-hosted.
2. **PDF and Word export now download directly through the browser**
   (no change needed from your side — it already works this way).

Everything else — the 159 templates, categories, clause library, sample
drafts, settings, login gate, language toggle, My Documents — is the exact
same frontend code, unchanged.

## What's in this folder

```
public/index.html   - the entire frontend (one file, same as before)
server.js           - the backend: serves the frontend + the /api/draft endpoint
package.json        - Node dependencies
.env.example         - copy this to .env and fill in your API key
```

## 1. Prerequisites

- **Node.js 18 or newer** installed (check with `node -v`)
- **An Anthropic API key** — sign up and create one at
  https://console.anthropic.com (requires adding billing details there;
  Anthropic charges per request based on the model and length of each draft)

## 2. Run it locally first

```
npm install
cp .env.example .env
```

Open `.env` in a text editor and paste in your real API key:

```
ANTHROPIC_API_KEY=sk-ant-your-real-key-here
```

Then start it:

```
npm start
```

Open **http://localhost:3000** in your browser. Everything should work
exactly like the version you tested inside Claude, including AI drafting
and PDF/Word export.

## 3. Putting it on your own domain

Because this now includes a real backend process (not just static files),
it needs a host that can **run Node.js continuously** — not plain static
file hosting. A few common ways to do that:

- **A VPS you already have** (e.g. a Hostinger/DigitalOcean/AWS Lightsail
  server): install Node 18+, copy this folder up, run `npm install`, set
  your `.env` file on the server, then run it with a process manager so it
  stays running, e.g. `pm2 start server.js --name samis-draft-ai`. Point
  your domain's DNS at the server and put a reverse proxy (nginx or Caddy)
  in front of it for HTTPS.
- **A Node-friendly platform** (Render, Railway, Fly.io, or similar): these
  let you connect a GitHub repo or upload this folder directly, set
  `ANTHROPIC_API_KEY` as an environment variable in their dashboard (never
  commit your real key to a public repo), and they handle HTTPS and keeping
  it running for you. Usually the simplest option if you don't already run
  your own server.

Either way, the only environment variable you must set is
`ANTHROPIC_API_KEY`. `PORT` is usually set automatically by the host.

## 4. Before you let real clients use this

A few things that are fine for your own personal use but worth knowing
about before treating this as a public client-facing product:

- **The login is not real security.** The email/password check is a single
  hardcoded pair written directly in `public/index.html` (search for
  `OWNER_EMAIL` and `OWNER_PASSWORD` near the top of the script). Anyone who
  views the page source can read it. It stops casual visitors, not someone
  who knows to look. Change that password before sharing the link with
  anyone, and understand it isn't a substitute for real authentication.
- **No shared database.** Every saved document lives in that one browser's
  local storage. Open the site on a different device or clear your browser
  data, and those documents are gone — nothing is backed up anywhere, and
  two people using the same link don't see each other's documents (each
  browser has its own separate copy).
- **No usage cap beyond the basic rate limiter** included in `server.js`
  (10 drafting requests per minute per visitor, to stop the worst abuse). If
  this gets shared publicly, someone could still run up a real API bill. For
  a public launch, add real user accounts and a usage quota per account.
- **Model names may go out of date.** The model names in `.env.example`
  are current as of when this was built. If Anthropic retires a model name,
  edit `ANTHROPIC_MODEL_DEFAULT` / `ANTHROPIC_MODEL_COMPLEX` in your `.env`
  to a current one listed at https://console.anthropic.com.

## 5. If something doesn't work

- Nothing loads at all → check the terminal running `npm start` for errors;
  most often it's a missing `.env` file or Node version below 18.
- The page loads but drafting fails → check the terminal logs; the most
  common cause is a missing or invalid `ANTHROPIC_API_KEY`, or a model name
  Anthropic no longer supports.
- PDF/Word export doesn't start a download → that part runs entirely in the
  browser and doesn't depend on the server, so check the browser's own
  download settings/permissions first.
