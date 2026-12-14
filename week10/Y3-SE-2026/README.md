# Week 10 live demo: testing the Campus Events API

The NestJS API from the week 10 slides ("W10 Testing"), ready to run in class. It is the
week 10 solution API (same entities, names and tests as the slides), plus a small
`demo/` file with the bad tests from Activity 1 and this list of live changes.
Every live change below was tried on this project, and the results shown are what it gave.

| Command | What runs | Slides | Database? |
| --- | --- | --- | --- |
| `npm test` | 28 unit tests, fake PrismaService (`src/**/*.spec.ts`) | 6, 11, 12, 16 | No |
| `npm run test:watch` | Unit tests, re-run on every save (best while editing live) | 6 | No |
| `npm run test:e2e` | 35 e2e tests with Supertest (`test/*.e2e-spec.ts`) | 13, 14, 21–24 | Yes |
| `npm run test:cov` | Unit tests + coverage report and thresholds | 15 | No |
| `npm run test:demo` | 5 "bad vs good" tests from Activity 1 (`demo/`) | 7, 9 | No |

## Setup (once, before class)

Needs Node 22+ and Docker Desktop (for PostgreSQL).

```bash
cp .env.example .env          # first: npm install needs DATABASE_URL for prisma generate
docker compose up -d          # PostgreSQL 17 with campus_events and campus_events_test
npm install                   # also runs prisma generate
npx prisma migrate dev        # dev database
npx prisma db seed            # 3 users, 6 events
npm test                      # 28 passed, no database used
npm run test:e2e              # 35 passed; migrates and resets campus_events_test itself
npm run start:dev             # optional: the API on http://localhost:3000
```

Seed logins: `organiser@example.edu` / `organiser-pass`, `club@example.edu` / `club-pass`,
`dara@example.edu` / `student-pass`. `requests.http` has ready requests (VS Code REST Client).

Notes:
- The e2e run prints one red `ERROR ... ECONNREFUSED db.internal` line. That is on purpose: the
  security test "an unexpected error returns a plain 500" points Prisma at a host that does not exist.
- Before you edit in class, run `git init && git add -A && git commit -m start`.
  After each live change, `git checkout .` puts the code back.
- Without Docker: any local PostgreSQL works. Create the databases `campus_events` and
  `campus_events_test`, and change the user and password in `.env` and `.env.test`.

## Live changes, in slide order

Keep `npm run test:watch` open in a second terminal while you edit.

### 1. "See it fail" (slides 6, 7)

`src/bookings/bookings.service.spec.ts`, test "409 with the number of seats left when the update
changed no row": change `booked: 29` to `booked: 28`. Red: the message is now `Only 2 seat(s) left`.
Change it back: green. Rule 4, "can fail".

### 2. Bad tests vs good tests (slide 9, Activity 1)

`npm run test:demo`: 5 green. Now break `src/bookings/bookings.service.ts`, at the end of `book()`:

```ts
return tx.booking.create({ data: { ...dto, eventId, userId: 1 } }); // was user.id
```

`npm run test:demo` again: "BAD test 1" (no expect) and "BAD test 5" (tests the mock) stay
green, only "GOOD test 1" goes red. `npm test` goes red too ("adds the seats only if they still fit...").

BAD test 2 (no `await`): Vitest 4 still checks an un-awaited `expect(...).rejects` when the test
ends, so here it does go red when the code is wrong. Jest does not do that. The rule stays: always
`await expect(...).rejects`. (The speaker notes say "Vitest only prints a warning"; with Vitest 4.1
the test also fails.)

### 3. Test doubles (slides 8, 11)

Show `src/testing/prisma-mock.ts` (every method is a `vi.fn()`) and `src/testing/fixtures.ts`
(`anEvent({ booked: 29 })`). In any unit test, add
`console.log(prisma.event.updateMany.mock.calls)` after the act line to show what `vi.fn()` records.

### 4. Write Activity 2 live (slide 16)

In `bookings.service.spec.ts`, replace the "409 with the number of seats left..." test with
`it.todo('409 with the number of seats left when the update changed no row');`.
`npm test` shows 1 todo. Write it again with the class from the slide's skeleton. Then show
the common mistakes from the speaker notes:
- remove `prisma.event.updateMany.mockResolvedValue({ count: 0 })`: red for the wrong reason
  (received a `TypeError`, not the 409);
- check only `rejects.toThrow(ConflictException)`: green even with a wrong number of seats.

### 5. Testing errors: 404 and nothing written (slide 12)

In `book()`, delete the line `if (!event) throw new NotFoundException(...)`. Red:
"404 when the event does not exist, without writing anything".

### 6. Coverage (slide 15)

`npm run test:cov`, then open `coverage/index.html`. Change the tests "409 with the number of
seats left..." and "never says a negative number..." to `it.skip(`. Run again:
`bookings.service.ts` drops to 88% of lines and lines 65–66 (the `count === 0` branch) are uncovered.

The run still passes, because the threshold `'src/**/*.service.ts'` is measured over all services
together. To show it fail, change that key in `vitest.config.ts` to `'src/bookings/*.service.ts'`:
`ERROR: Coverage for lines (88%) does not meet "src/bookings/*.service.ts" threshold (90%)`.

### 7. E2E with Supertest (slides 13, 14)

Show `vitest.config.e2e.ts`, `test/global-setup.ts`, `.env.test` and the test
"POST /events: 401 without a token, 403 for a student, 201 for an organiser" in
`test/api.e2e-spec.ts`. Live change: in `src/setup.ts`, comment out the whole
`app.useGlobalPipes(...)` call. 4 e2e tests go red, including "validation still runs: 400 for
invalid data...". That is why the tests call the same `configureApp()` as `main.ts`.

### 8. Activity 3: which tests catch the bug? (slide 24)

Make each bug alone, run `npm test` and `npm run test:e2e`, then undo it.

| # | Bug | Unit (`npm test`) | E2E (`npm run test:e2e`) |
| --- | --- | --- | --- |
| 1 | Unique index removed from the database (commands below) | all green | 2 red: "a second booking for the same event..." (E3), "a double click..." (E2) |
| 2 | `booked: { lte: ...` → `booked: { lt: ...` in `bookings.service.ts` | 1 red: "adds the seats only if they still fit..." (U1) | 1 red: "ten students book the last 3 seats..." (E1) |
| 3 | `e.code === 'P2002'` → `'P2003'` in `bookings.service.ts` | 1 red: "turns the unique constraint error (P2002)..." (U2) | 2 red: E2, E3 |
| 4 | `@Post('events/:id/bookings')` → `@Post('events/:id/booking')` in `bookings.controller.ts` | all green | 11 red (every booking test, E1–E3 included) |

Bug 1 without writing a migration: drop the index in the test database, run, then put it back.

```bash
docker compose exec db psql -U postgres -d campus_events_test -c 'DROP INDEX "Booking_userId_eventId_key";'
npm run test:e2e        # E2 and E3 red; U2 in npm test stays green
docker compose exec db psql -U postgres -d campus_events_test -c 'CREATE UNIQUE INDEX "Booking_userId_eventId_key" ON "Booking"("userId", "eventId");'
```

(The slide's way, removing `@@unique` from `prisma/schema.prisma` and migrating, also works but
leaves an extra migration behind.)

### 9. Red, green, refactor: one booking per student (slides 21–23)

1. Drop the unique index (bug 1 above). `npm run test:e2e`: E2 and E3 red. Read the four test
   names under "one booking per student per event (week 10, written test-first)": they are the spec.
2. The wrong fix from slide 22. At the top of `create()` in `bookings.service.ts` paste:

   ```ts
   const existing = await this.prisma.booking.findFirst({
     where: { userId: user.id, eventId },
   });
   if (existing) {
     throw new ConflictException('You already booked this event');
   }
   await new Promise((r) => setTimeout(r, 50)); // widen the gap, demo only
   return this.book(eventId, dto, user);
   ```

   `npm run test:e2e`: "a second booking..." is green now, "a double click..." stays red
   (two 201s). Important: keep the `setTimeout` line. Without it, the test database on one
   laptop answers so fast that the two requests rarely overlap, and the double-click test
   passed in all of my runs. The delay makes the gap between check and insert visible every time.
3. The real fix: put the index back (command above) and remove the pasted lines, so the
   `try/catch` with `P2002` runs again (`git checkout src`). All 35 green.

## What is where

```
src/bookings/bookings.service.ts       the rules: seats, 404, 409, P2002, ownership
src/bookings/bookings.service.spec.ts  unit tests from slides 11, 12, 16
src/testing/prisma-mock.ts             createPrismaMock(): the fake PrismaService
src/testing/fixtures.ts                anEvent(), aBooking(), dara, organiser, club
test/api.e2e-spec.ts                   Supertest e2e, incl. the test-first booking rule
test/security.e2e-spec.ts              week 9 security tests
demo/bad-tests.demo.ts                 Activity 1 bad tests next to good ones
prisma/schema.prisma                   @@unique([userId, eventId]) on Booking
```

The Vue tests (slides 18–20) are in the `web/` folder of the week 10 solution, not here.
