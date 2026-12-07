# Week 9 Security Audit

| Problem | Where | Attack | Fix | Test |
| --- | --- | --- | --- | --- |
| SQL Injection (A03) | `api/src/events/events.service.ts` (`findAll`) | `GET /events?search=' OR '1'='1` returns all events; `x'); DROP TABLE "Event"; --` injects SQL via `$queryRawUnsafe`. | Replaced `$queryRawUnsafe` with Prisma's parameterized `findMany` using `contains` + `mode: 'insensitive'`. | `api/test/security.e2e-spec.ts` (`A03 Injection`) |
| Stored XSS (A03) | `web/src/pages/EventDetailPage.vue` | Organiser puts `<img src="x" onerror="window.hacked = true">` in event description; `v-html` executes it in visitors' browsers. | Replaced `v-html` with text interpolation `{{ event.description }}` and CSS `white-space: pre-line`. | `web/tests/xss.test.ts` |
| Mass Assignment (A01) | `api/src/auth/dto/register.dto.ts`, `api/src/auth/auth.service.ts` | `POST /auth/register` with `"role": "ORGANISER"` grants elevated privileges. | Removed `role` from `RegisterDto` and `AuthService.register`; `ValidationPipe` (`forbidNonWhitelisted: true`) now rejects `role` with `400`. | `api/test/security.e2e-spec.ts` (`mass assignment`) |
| IDOR (A01) | `api/src/bookings/bookings.service.ts` (`findOne`) | Authenticated user sends `GET /bookings/<otherId>` and reads another user's booking. | Delegated `findOne` to `findOwned(id, user)`, which throws `403 Forbidden` when `booking.userId !== user.id`. | `api/test/security.e2e-spec.ts` (`IDOR`) |
| Sensitive Data Exposure (A02) | `api/src/auth/auth.service.ts` (`me`) | `GET /auth/me` returned the full Prisma `User` record including `passwordHash`. | Wrapped the returned user with `toPublicUser(user)` to strip `passwordHash`. | `api/test/security.e2e-spec.ts` (`no response contains a password hash`) |
| Weak / Default JWT Secret (A02) | `api/src/auth/jwt-options.ts` | App fell back to hardcoded `'secret'` when `JWT_SECRET` was missing, allowing attackers to forge JWTs. | Throw on startup if `JWT_SECRET` is missing or shorter than 32 characters. | `api/src/auth/jwt-options.spec.ts` |
| Stack Trace / Error Leakage (A05) | `api/src/setup.ts`, `api/src/all-exceptions.filter.ts` | Triggering an unhandled error returned the internal error message and stack trace (e.g., DB host/user). | Removed `AllExceptionsFilter` so NestJS's default exception filter returns a plain `500 Internal server error`. | `api/test/security.e2e-spec.ts` (`unexpected error returns a plain 500`) |
| Missing Security Headers (A05) | `api/src/setup.ts` | `GET /events` exposed `X-Powered-By: Express` and omitted `Content-Security-Policy`, `X-Content-Type-Options`, and `X-Frame-Options`. | Added `app.use(helmet())` in `configureApp`. | `api/test/security.e2e-spec.ts` (`sends security headers`) |
| Permissive CORS (A05) | `api/src/setup.ts` | Request with `Origin: https://evil.example` received `Access-Control-Allow-Origin: https://evil.example` with credentials allowed. | Restricted `app.enableCors` to `{ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' }`. | `api/test/security.e2e-spec.ts` (`CORS`) |
| Brute-Force / Missing Rate Limit (A07) | `api/src/app.module.ts`, `api/src/auth/auth.controller.ts` | Sending 20+ consecutive `POST /auth/login` requests was unrestricted. | Configured `ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }])` and applied `@UseGuards(ThrottlerGuard)` to `login` and `register`. | `api/test/security.e2e-spec.ts` (`6th login attempt in a minute gets 429`) |

## Dependency Audit (`npm audit`)

- **`api/`**: 21 vulnerabilities reported (2 low, 8 moderate, 10 high, 1 critical) in transitive dependencies.
- **`web/`**: 8 vulnerabilities reported (7 moderate, 1 high) in transitive dependencies.
