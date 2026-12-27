# Monito Monita

A Christmas name draw (Filipino Secret Santa) for one party. Players join with a username and password and their
names appear on a live wheel. Nobody can draw until the **admin presses START**. Then each player taps SPIN and sees
only their own monito/monita.

## How it works

| Who | What they see |
| --- | --- |
| **Player** | Register / log in → lobby with the live wheel and "Waiting for the admin…" → after START: **SPIN** → their monito/monita (tap the name to hide it) |
| **Admin** | Players list (remove while in the lobby) → big **START** button (needs 3+ players) → hidden **Show pairs** list → **Reset game** |

- Nobody draws themselves, and everyone is in one big circle (no A↔B swaps).
- The database only lets a player read **their own** draw. Only the admin can read all pairs.
- Nobody can join after START. Reset reopens the lobby.
- The admin is a separate account and is not on the wheel.

## Stack

Vite + React (same setup as the other Vercel projects), with [Supabase](https://supabase.com) for accounts, data and
live updates. Hosted on Vercel.

| Path | What it is |
| --- | --- |
| `src/App.jsx` | Picks the screen: login, player or admin |
| `src/pages/Auth.jsx` | Register / log in (username + password) |
| `src/pages/Player.jsx` | Lobby, SPIN, result |
| `src/pages/Admin.jsx` | START, pairs, remove, reset |
| `src/components/Wheel.jsx` | The spinning wheel |
| `src/lib/useGame.js` | Live players + game status |
| `src/lib/supabase.js` | Supabase connection, username → login mapping, error messages |
| `supabase/schema.sql` | Database tables, security rules and the START / RESET / REMOVE actions |

## Setup

See **[docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md)** for the full step-by-step guide (Supabase, local run, Vercel).

```bash
cp .env.example .env.local   # then fill in the two Supabase values
npm install
npm run dev                  # http://localhost:5173
npm run build                # production build in dist/
```
