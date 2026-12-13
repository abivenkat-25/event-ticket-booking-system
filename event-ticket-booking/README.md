# Stubly — Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata.

- **Backend:** Node.js + TypeScript, Express, SQLite (`better-sqlite3`, on-disk file), JWT auth, Zod validation
- **Frontend:** React (Vite), Tailwind CSS, React Router
- **Tests:** Jest + Supertest (59 tests, ~95% statement coverage). See [`docs/test-report.txt`](docs/test-report.txt)

Users register/log in, browse and search upcoming events, book a chosen number of tickets and cancel bookings
before the event starts. Admins can add, edit and delete events and add seats.

## Project layout

```
backend/    Express API  (routes -> services -> repositories -> SQLite)
frontend/   React SPA
docs/       test report and screenshots
prompts/    raw AI chat history (see prompts/README.md)
```

Design notes (SOLID): routes only translate HTTP; services hold business rules and receive their dependencies
(repositories, clock) through constructors; repositories are the only code that touches SQL.
Booking and cancellation run in one DB transaction, and seat reservation uses a conditional
`UPDATE ... WHERE seats_available >= ?`, so seats can never go negative, even under concurrent requests.

## Run locally

Requires Node.js 18+.

**1. Backend** (http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env        # optional; defaults are built in
npm run seed                # creates demo accounts + sample events
npm run dev
```

Demo logins from the seed: `admin@example.com / Admin@1234` and `user@example.com / User@1234`.
Public registration always creates a normal user; admins come from the seed script only.

**2. Frontend** (http://localhost:5173, proxies `/api` to the backend)

```bash
cd frontend
npm install
npm run dev
```

**3. Tests**

```bash
cd backend
npm test                 # run the suite
npm run test:coverage    # with coverage
```

## API

All endpoints except register/login need `Authorization: Bearer <token>`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/register` | `{name, email, password}` |
| POST | `/api/auth/login` | `{email, password}` |
| GET | `/api/events` | upcoming events, soonest first |
| GET | `/api/events/search` | `name, venue, category, from, to, minPrice, maxPrice` (upcoming events only) |
| POST | `/api/events` | admin. `{code, name, venue, category, dateTime, price, seatsAvailable}` |
| PUT | `/api/events/:id` | admin, partial update |
| DELETE | `/api/events/:id` | admin; refused while confirmed bookings exist |
| POST | `/api/events/:id/book` | `{tickets}` |
| POST | `/api/events/:id/add-seats` | admin. `{seats}` |
| GET | `/api/bookings/me` | the caller's bookings, with event details |
| POST | `/api/bookings/:id/cancel` | owner only, before the event starts |

Errors come back as `{ "error": "message" }` with 400 (validation), 401, 403, 404 or 409 (duplicate event code,
not enough seats, already cancelled).

## Screenshots

_Add screenshots of the running app to `docs/screenshots/` and link them here (login, events, booking dialog,
My bookings, admin)._

## Test report

Latest run: 3 suites, 59 tests passed. Statements 95%, branches 85%, functions 96%, lines 96%.
Full output: [`docs/test-report.txt`](docs/test-report.txt).

## My AI Usage

> **Fill this in yourself, honestly, before submitting.** The text below is a starting point; edit it to match
> what you really did.

- **Tools used:** Claude (Anthropic) via the Claude chat app. _(Add any others, e.g. Copilot, ChatGPT.)_
- **How I used them:** Claude generated the initial scaffold: the Express/SQLite backend, the Jest/Supertest
  test suite and the React/Tailwind frontend. _(Describe what you reviewed, changed, wrote yourself and debugged.)_
- **Reflection:** _(Write your own: what AI sped up, what you had to correct, what you learned, what you would
  do differently.)_

Chat history is in [`prompts/`](prompts/).
