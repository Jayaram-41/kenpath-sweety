# Sweety

Sweety is a small web app for a person with diabetes to log up to four blood glucose readings a day and to read daily and monthly summaries. The four slots are Morning (fasting), After breakfast, After lunch, and After dinner.

## Stack

- Node.js 20+ with Express (ES modules, plain JavaScript)
- PostgreSQL
- React with Vite
- bcrypt for passwords, a JWT in an httpOnly cookie for the session
- `node:test` and supertest for the API tests

## Project structure

```
.
├── client/         React UI (Vite, proxied `/api` to the server)
├── server/         Express API
│   ├── db/         PostgreSQL schema
│   ├── scripts/    database setup and demo seed
│   ├── src/        routes, queries, validation, middleware
│   └── test/       API tests
├── screenshots/    UI captures
└── .env.example    every variable the app reads
```

## Prerequisites

- Node.js 20 or newer
- PostgreSQL 14 or newer

## Setup

1. Clone the repository and enter it:

   ```bash
   git clone https://github.com/Jayaram-41/kenpath-sweety
   cd kenpath-sweety
   ```

2. Install dependencies:

   ```bash
   cd server && npm install
   cd ../client && npm install
   cd ..
   ```

3. Copy the example env file and fill in `DATABASE_URL` and `JWT_SECRET`:

   ```bash
   cp .env.example .env
   ```

   Point `DATABASE_URL` at an empty PostgreSQL database you can create, and replace `JWT_SECRET` with a long random string. Leave `PORT` at `4000` unless you need another port. `TEST_DATABASE_URL` is only required for tests.

4. Create the database (if needed) and apply the schema:

   ```bash
   cd server
   npm run db:setup
   ```

5. Load the demo user and sample readings:

   ```bash
   npm run db:seed
   ```

6. Run the API and the UI in two terminals:

   ```bash
   cd server
   npm run dev
   ```

   ```bash
   cd client
   npm run dev
   ```

   The API listens on port 4000. Open the URL Vite prints (usually http://localhost:5173). The Vite dev server proxies `/api` to the API, so the browser talks to one origin.

## Demo account

- Email: `demo@sweety.test`
- Password: `Demo1234!`

`npm run db:seed` prints the same pair when it finishes.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Liveness check |
| POST | `/api/auth/register` | Create an account and set the session cookie |
| POST | `/api/auth/login` | Sign in and set the session cookie |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | Return the signed-in user |
| GET | `/api/readings` | List the signed-in user's readings for a date (`?date=`, defaults to today) |
| POST | `/api/readings` | Add a reading |
| PUT | `/api/readings/:id` | Update a reading the user owns |
| DELETE | `/api/readings/:id` | Delete a reading the user owns |
| GET | `/api/reports` | Summary for `range=daily`, `mtd`, or `monthly` (`?date=` optional) |

Readings and reports are scoped to the signed-in user. A reading has a date, a slot, and a whole-number value in mg/dl.

Validation rules (first failure wins; messages are quoted exactly):

- A value is required: `"Please enter a glucose value."`
- The value must be a whole number from 40 to 600: `"Value must be between 40 and 600 mg/dl."`
- Only one reading per slot per day: `"You already have an After lunch reading for this date."`
- At most four readings per day: `"You can add only 4 readings per day."`
- The date cannot be after today: `"Date cannot be in the future."`

## Tests

From `server/`:

```bash
npm test
```

Tests use `TEST_DATABASE_URL`. That variable must be set and must differ from `DATABASE_URL`; the suite refuses to run otherwise, so it never touches the development database. Each file rebuilds the public schema, then truncates data between cases.

## Screenshots

![Today](screenshots/today.png)

![Daily report](screenshots/reports-daily.png)

![Monthly report](screenshots/reports-monthly.png)

![Sign in](screenshots/sign-in.png)

![Empty state](screenshots/empty-state.png)

A screen recording is optional.

## Notes

### Assumptions

- Today, and the future-date rule, use the server's local date.
- One reading per slot per day; a second entry in the same slot is a correction, not a new reading.
- The four-per-day limit rests on the one-per-slot rule, with a count check as a backstop.
- Glucose values are whole numbers in mg/dl.
- Report ranges follow calendar months.
- The session is a seven-day cookie with no refresh or revocation list.

### Improvements

- Password reset, and a shorter session with refresh.
- Rate limiting on the auth routes.
- A history view and a trend chart.
- A timezone per user.
- Browser tests for the two main flows.

## Submission checklist

- The repository is public and the default branch is main.
- `.env` is not tracked: `git log --all -- .env` finds nothing.
- `.env.example` lists every variable the app reads.
- A fresh clone against an empty database reaches a working app by following Setup alone.
- Screenshots are in `screenshots/` and the paths in the README are right.
- Commits are small and named for what they did, not one final dump.
