# 📅 Event Registration System

A database-driven web application for managing **events** and **participant registrations**.
Built for the Node.js Final Activity (Express • MongoDB • Mongoose • EJS • Bootstrap).

| | |
|---|---|
| **Deployed URL** | `https://YOUR-APP-NAME.onrender.com` _(replace after deployment)_ |
| **GitHub repository** | `https://github.com/ChristineAntolin/event-registration.git` |
| **Developer(s)** | Christine Antolin & Micaella Shane Almoite |

## Project Overview

Organizers use this system to create events, register participants, and track each
registration's status (Pending / Confirmed / Cancelled). Only authorized users can log in.
What a user may do depends on their role: **Admin** or **Staff**.

**Tech stack:** Node.js · Express 5 · MongoDB (Atlas) · Mongoose · EJS · Bootstrap 5 ·
express-session + connect-mongo · bcryptjs · Node `crypto` (AES-256-GCM) · Render

## Features

- Session-based login/logout (`express-session`); sessions are stored in MongoDB (`connect-mongo`), not in memory
- Two roles with different permissions (see the table below)
- Full CRUD for **Events** and **Registrations**, with server-side validation and clear success/error messages
- Delete confirmation (Bootstrap modal) before any record is deleted
- **Search, filter, and sort** on the Events and Registrations lists
- **Dashboard** with live counts (events, upcoming events, registrations by status)
- **Status tracking** for registrations (Pending / Confirmed / Cancelled)
- Business rules: an event cannot be over-booked (capacity check) and the same email cannot register twice for one event
- Passwords hashed with **bcryptjs** (12 salt rounds)
- Participant phone numbers encrypted with **AES-256-GCM**
- Secure session cookies: `httpOnly`, `secure` in production, `sameSite=lax`
- Responsive Bootstrap interface with a consistent layout and navigation

## Test Accounts

Fictional accounts created by `npm run seed`:

| Role  | Username | Password    |
|-------|----------|-------------|
| Admin | `admin`  | `Admin@123` |
| Staff | `staff`  | `Staff@123` |

### Role permissions

| Action | Admin | Staff |
|--------|:-----:|:-----:|
| Log in / log out / view dashboard | ✅ | ✅ |
| View, add, and edit events | ✅ | ✅ |
| View, add, and edit registrations | ✅ | ✅ |
| **Delete** events (also deletes that event's registrations) | ✅ | ❌ 403 |
| **Delete** registrations | ✅ | ❌ 403 |
| **Manage users** (`/users`: create, change role, delete) | ✅ | ❌ 403 |

Not logged in → every private page redirects to `/login`.
Logged in without permission → **403 Access Denied** page.

## Database Collections

| Collection | Fields |
|------------|--------|
| **users** | name, username (unique), passwordHash (bcrypt), role (`admin` / `staff`), timestamps |
| **events** | title, description, venue, date, capacity, timestamps |
| **registrations** | **event** (ObjectId → events), fullName, email, **phoneEncrypted** (AES-256-GCM), status (`Pending` / `Confirmed` / `Cancelled`), **registeredBy** (ObjectId → users), timestamps |
| **sessions** | created automatically by connect-mongo |

**Relationships**

```
Event 1 ───< many Registrations      (registrations.event      → events._id)
User  1 ───< many Registrations      (registrations.registeredBy → users._id)
```

`populate()` is used in:
- **Registrations list** — `populate('event', 'title date')`
- **Registration details page** — `populate('event')` and `populate('registeredBy', 'name')`
- **Dashboard** — recent registrations with `populate('event', 'title')`

A unique compound index on `(event, email)` prevents duplicate registrations.

## Main Pages / Routes

| Route | Description | Access |
|-------|-------------|--------|
| `GET /login`, `POST /login`, `POST /logout` | Login and logout | Public / any |
| `GET /` | Dashboard | Logged in |
| `GET /events`, `/events/new`, `/events/:id`, `/events/:id/edit` | List (search/filter/sort), create, details, edit | Logged in |
| `POST /events/:id/delete` | Delete event | **Admin** |
| `GET /registrations`, `/registrations/new`, `/registrations/:id`, `/registrations/:id/edit` | List (search/filter/sort), create, details (populate), edit | Logged in |
| `POST /registrations/:id/delete` | Delete registration | **Admin** |
| `GET /users` and its actions | User account management | **Admin** |

## Local Setup

1. Install [Node.js 18+](https://nodejs.org) and have MongoDB running locally (or use a MongoDB Atlas URI).
2. Install packages:
   ```bash
   npm install
   ```
3. Create a file named `.env` in the project root (see [Environment Variables](#environment-variables)) with this content:
   ```
   PORT=3000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/event_registration
   SESSION_SECRET=<paste a generated value>
   ENCRYPTION_KEY=<paste a generated 64-character value>
   ```
   Generate your own secrets:
   ```bash
   # ENCRYPTION_KEY (64 hex characters)
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   # SESSION_SECRET
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
4. Add the fictional sample data:
   ```bash
   npm run seed
   ```
   > ⚠️ The seed script **deletes** existing users, events, and registrations first.
5. Start the app:
   ```bash
   npm start
   ```
   Open http://localhost:3000 and log in with a test account.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB / Atlas connection string |
| `SESSION_SECRET` | Long random string used to sign the session cookie |
| `ENCRYPTION_KEY` | 64 hex characters (32 bytes) for AES-256-GCM |
| `NODE_ENV` | Set to `production` on the hosting platform |
| `PORT` | Set automatically by Render/Railway |

The app refuses to start if `MONGODB_URI`, `SESSION_SECRET`, or `ENCRYPTION_KEY` is missing,
or if `ENCRYPTION_KEY` is not exactly 64 hex characters.
`.env` is listed in `.gitignore` and is **never** committed.

## Deployment (MongoDB Atlas + Render)

1. **Atlas:** create a free cluster → *Database Access* (create a user) → *Network Access* (allow `0.0.0.0/0`) → *Connect* → copy the connection string and add the database name (e.g. `/event_registration`).
2. **GitHub:** push this project (`.env` and `node_modules` are ignored by `.gitignore`).
3. **Render:** New → Web Service → connect the repo.
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`, `ENCRYPTION_KEY`
     (use **new** random values for production)
4. Seed the Atlas database **once** from your computer: put the Atlas URI and the **same** `ENCRYPTION_KEY` you set on Render in your local `.env`, then run `npm run seed`.
5. Open the Render URL and test the login on the deployed site.

> The free Render plan sleeps after inactivity, so the first request may take about 30–60 seconds.

## Project Structure

```
config/        database connection
controllers/   auth, dashboard, event, registration, user logic
middleware/    auth.js (requireLogin), role.js (requireRole)
models/        User, Event, Registration (Mongoose schemas)
routes/        auth, event, registration, user routes
utils/         crypto.js (AES-256-GCM), helpers.js
views/         EJS pages + partials
public/        CSS
app.js         server setup, session, routes
seed.js        fictional sample data
```

## Security Notes

- **bcrypt is hashing, not encryption.** A hash cannot be reversed, so at login the app uses
  `bcrypt.compare(typedPassword, storedHash)` — it never "decrypts" a password.
- **AES-256-GCM is reversible encryption**, used for the participant phone number.
  It is stored as `iv:authTag:ciphertext` (hex):
  - **Key** – `ENCRYPTION_KEY` (environment variable, never in GitHub)
  - **IV** – 12 random bytes, new for every encryption
  - **Auth tag** – detects tampering; decryption fails if the stored data was changed
  - **Ciphertext** – the encrypted phone number
- `requireLogin` checks `req.session.user`; if missing, the user is redirected to `/login`.
- `requireRole('admin')` returns a **403 Access Denied** page for non-admins.
- On login the session ID is regenerated (`req.session.regenerate`); on logout the session is destroyed (`req.session.destroy`) and the cookie is cleared.
- Sessions expire after 1 hour. After expiry or logout, protected pages redirect to the login page.
- Login input is cast with `String()` to block NoSQL-injection payloads; search text is regex-escaped; EJS escapes all output (`<%= %>`).
- Secrets (database URI, session secret, encryption key) live only in environment variables.

### Known limitations

- No CSRF tokens; protection relies on `sameSite=lax` cookies and POST-only state changes.
- No login rate limiting.
- Changing `ENCRYPTION_KEY` makes previously encrypted phone numbers unreadable (re-run `npm run seed`).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Missing environment variable: ...` on start | Create the `.env` file (see Local Setup, step 3) and fill in all values |
| `ENCRYPTION_KEY must be exactly 64 hex characters` | Regenerate it with the `crypto` command above |
| Cannot log in locally | Run `npm run seed`; make sure `NODE_ENV` is **not** `production` when using plain `http://localhost` (secure cookies need HTTPS) |
| Phone shows `[unable to decrypt]` | The data was encrypted with a different `ENCRYPTION_KEY` — re-run `npm run seed` |