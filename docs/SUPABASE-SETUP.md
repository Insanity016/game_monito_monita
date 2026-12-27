# Setting up Supabase (free) and Vercel

About 15 minutes. You do this once.

**What Supabase is:** the free online database that stores the accounts, the players and the draw, and updates
everyone's screen live. **What Vercel is:** where the website itself is hosted.

**About "free":** no credit card needed. A free Supabase project **pauses after 7 days with no activity**. If that
happens, log in to supabase.com and click **Restore project**. Open the site once a few days before the party.

---

## Part 1: Supabase

### 1. Create an account
Go to **supabase.com**, click **Start your project**, and sign up with **GitHub**.

### 2. Create the project
1. Click **New project**.
2. **Name:** `monito-monita`
3. **Database password:** click **Generate** and save it somewhere (the website does not use it).
4. **Region:** **Southeast Asia (Singapore)**, the fastest from the Philippines.
5. Click **Create new project** and wait 1–2 minutes.

### 3. Turn OFF email confirmation (important)
Players only use a username, so Supabase must not try to send emails.
1. Left menu: **Authentication** → **Sign In / Providers** (on some screens: **Providers → Email**).
2. Switch **Confirm email** **OFF**.
3. Click **Save**.

### 4. Create the database
1. Left menu: **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this project, copy **all** of it, and paste it in.
3. Click **Run**. You should see **"Success. No rows returned."**

### 5. Create the admin account
1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. **Email:** `admin@monito-monita.app` (this makes the username `admin`).
3. **Password:** something strong that only you know.
4. Tick **Auto Confirm User**, then click **Create user**.
5. Back in **SQL Editor**, new query, paste this, then click **Run**:
   ```sql
   update public.profiles set is_admin = true where username = 'admin';
   ```
   It should say **1 row affected**.

You log in on the website with username **admin** and that password. Your own **player** account you register on
the website like everyone else.

> Want a different admin username, like `boss`? Use `boss@monito-monita.app` in step 2 and
> `where username = 'boss'` in step 5.

### 6. Copy your two keys
**Project Settings** (gear icon, bottom left) → **API Keys** (or click **Connect** at the top). Copy:

| Name in Supabase | Goes into |
| --- | --- |
| **Project URL** (`https://xxxx.supabase.co`) | `VITE_SUPABASE_URL` |
| **Publishable key** (`sb_publishable_…`) or, on older screens, the **anon public** key (`eyJ…`) | `VITE_SUPABASE_KEY` |

These two are safe in a website. **Never** use or share the **secret** / **service_role** key.

---

## Part 2: Try it on your computer (optional)

1. In the project folder, copy `.env.example` to a new file named `.env.local`.
2. Paste your two values into it.
3. Run:
   ```bash
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

---

## Part 3: Put it online with Vercel

1. Push this project to GitHub.
2. On **vercel.com**: **Add New → Project** → import the repository. Framework **Vite** is detected by itself.
3. Before clicking Deploy, open **Environment Variables** and add both:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_KEY` = your publishable / anon key
4. Click **Deploy**.

Added the variables after the first deploy? Go to **Deployments** → **⋯** → **Redeploy**: the values are read
only while the site is built.

---

## Party-day checklist

1. Open the site and log in as **admin** (on your laptop). Click **Copy invite link** and send it to the group.
2. On your phone, register your own **player** account. (One browser holds one login at a time: use a different
   phone, browser, or a private/incognito window for the second account.)
3. Watch the names appear on the wheel. Remove anyone who joined by mistake.
4. When everyone is in, press **START**.
5. Everyone taps **SPIN** on their own phone and sees only their monito/monita.
6. Something went wrong? **Reset game** deletes the draw and reopens the lobby. Then press START again.

Need to check who drew whom? Admin → **Show pairs**. It is hidden until you tap it, so you don't spoil your own.

## If something goes wrong

| Problem | Fix |
| --- | --- |
| The site says "Almost ready: connect Supabase" | The two variables are missing. Add them in Vercel and **Redeploy**. |
| Registering says Supabase asks for email confirmation | Part 1, step 3: turn **Confirm email** off. |
| Admin login shows the player screen | Run the `update … is_admin = true` query from step 5 with the right username. |
| "Too many attempts" | Supabase limits sign-ups from one Wi-Fi. Wait a minute, or use mobile data. |
| Site is slow or does not load after a week | The free project paused. supabase.com → **Restore project**. |
| Start over completely for next year | SQL Editor: `delete from auth.users where email <> 'admin@monito-monita.app';` then Reset game. |
