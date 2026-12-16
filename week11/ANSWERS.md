# Week 11 (W10b Playwright) — Answers

## 1. In Part D you created the events through the API, but booked through the page. Why not do everything through the page? Why not everything through the API?

Creating prerequisite test data through the API (`createEvent`) is fast, deterministic, and avoids repeatedly testing the event creation form in every booking test (only `D5` tests the creation form itself). On the other hand, we still perform the booking actions through the page because the goal of an E2E test is to verify the real user journey—form validation, button states, API calls from the browser, error alerts, and navigation—which doing everything through the API would skip.

## 2. The 47 Vue component tests pass with a fake API. Name one bug that only a Playwright test can find, and say why the component tests miss it.

A Playwright test can catch a CORS misconfiguration, a mismatched route path or payload shape between the Vue client and the NestJS API (for example, the API returning `{ statusCode, message }` or expecting a different field name than the frontend sends), or a real browser `localStorage`/navigation guard interaction across full page reloads. Component tests miss these bugs because they mock the API layer with hardcoded responses and run inside a simulated DOM (jsdom/happy-dom) without an actual HTTP server, database, or real browser navigation.

## 3. Why is `await expect(page).toHaveURL('/my-bookings')` reliable when `expect(page.url()).toContain('/my-bookings')` is not?

`expect(page.url()).toContain('/my-bookings')` reads `page.url()` synchronously immediately after clicking, before the `POST /bookings` request finishes and Vue Router navigates to `/my-bookings`, causing a race condition. By contrast, `await expect(page).toHaveURL('/my-bookings')` is a web-first async assertion that retries and polls the URL until it matches (up to the 5-second timeout) or fails cleanly.

## 4. Your test passes alone and fails when the whole suite runs. Give two possible causes and how you would find which one it is.

One cause is shared mutable state—for example, two tests running in parallel modifying or counting the same seeded event, or a test leaving extra records/bookings behind. Another cause is test order or concurrency exhaustion, such as a rate limit (`AUTH_RATE_LIMIT`) or running out of seats on a shared event when workers run concurrently. To diagnose which one it is, run the failing test repeatedly in isolation (`--repeat-each=3`), run with `--workers=1` to see if parallelism causes it, and inspect the Playwright trace/report for network responses (like 409 or 429) or extra elements on the page.

## 5. E2 mocks the booking request. What does that test prove, and what does it not prove?

E2 proves that when the backend responds to `POST /events/:id/bookings` with a `409 Conflict` JSON error (`{ statusCode: 409, message: 'Only 1 seat(s) left', error: 'Conflict' }`), the Vue app parses and displays the error message in an alert and re-enables the `Book` button so the user is not stuck. However, because the API is mocked with `page.route`, it does not prove that the real NestJS API actually returns `409` with that exact JSON shape under a concurrent seat shortage, nor that the database transaction prevents overbooking.
