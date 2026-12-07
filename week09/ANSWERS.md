# Week 9 Security Audit — Answers

## 1. Why does Prisma's `contains` stop SQL injection, when the hand-written query did not? What does the database receive in each case?

In the hand-written `$queryRawUnsafe` query, user input is concatenated directly into the SQL string, so the database receives a single combined SQL statement where quotes and keywords like `' OR '1'='1` are parsed as executable SQL syntax. With Prisma's `contains`, Prisma sends a parameterized query (e.g. `WHERE title ILIKE $1`) separately from the parameter values. Because the database compiles the SQL structure first and binds the user input strictly as data, special characters inside the search string can never alter the query's logic.

## 2. The API has a `ValidationPipe` with `whitelist: true`. Why did it not stop the `role` field, and what change made it stop it?

`whitelist: true` only strips or rejects properties that are **not** declared with validation decorators on the DTO class. Because `RegisterDto` explicitly declared `role` with `@IsOptional()` and `@IsIn(['STUDENT', 'ORGANISER'])`, `ValidationPipe` treated `role` as an allowed field. Removing `role` from `RegisterDto` (and not passing `dto.role` to `prisma.user.create`) caused `forbidNonWhitelisted: true` to reject any registration payload containing `role` with `400 Bad Request`.

## 3. Our API takes the token from the `Authorization` header, not from a cookie. Why does that protect us from CSRF? What would we need if we moved the token to a cookie?

Browsers automatically attach cookies to cross-site requests, allowing a malicious site to forge authenticated requests on a user's behalf, whereas an `Authorization: Bearer ...` header must be explicitly added by JavaScript and is never sent automatically by the browser. If we moved the token to a cookie, we would need to set `SameSite=Lax` (or `Strict`) on the cookie and/or implement CSRF tokens (such as the synchronizer token or double-submit cookie pattern) along with `HttpOnly` and `Secure` flags.

## 4. The CORS test still gets a 200 from the evil origin. So what does CORS protect, and what does it not protect?

CORS is a browser-enforced policy that prevents JavaScript running on an untrusted origin from **reading** the response of a cross-origin request when `Access-Control-Allow-Origin` does not match. It does not stop the server from receiving or executing simple requests (or non-browser clients like `curl` and scripts), so CORS is not a substitute for server-side authentication, authorization, or CSRF protection.

## 5. Behind Nginx on the VPS every request comes from `127.0.0.1`. What happens to the rate limit, and how do you fix it?

Because the rate limiter keys requests by the TCP remote IP (`req.ip`), every user behind Nginx appears to be `127.0.0.1`, meaning all users share a single 5-requests-per-minute bucket and one user can lock out everyone else. To fix it, configure Nginx to forward the real client IP in `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) and enable `app.set('trust proxy', 1)` in Express/NestJS so `req.ip` resolves to the client's actual IP address.
