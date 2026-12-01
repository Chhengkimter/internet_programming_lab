# Week 8 Practice — Answers

## 1. Give one request on the Campus Events API that returns 401 and one that returns 403. What is the difference?

Calling `GET /auth/me` (or `POST /events`) without an `Authorization: Bearer <token>` header returns **401 Unauthorized**. Calling `POST /events` with a valid student token (for example, Dara's token) returns **403 Forbidden**. The difference is that `401` means the server does not know who you are (missing, invalid, or expired credentials), whereas `403` means you are authenticated, but your role or ownership does not allow that action.

## 2. The database leaks. Why can the attacker not log in as Dara, even though they have her `passwordHash`? What would change if we had used SHA-256 without a salt?

Argon2 is a slow, memory-hard, one-way password hashing algorithm with a unique random salt per user, so the attacker cannot reverse `passwordHash` back to `student-pass` and brute-forcing it is computationally expensive. Because `POST /auth/login` expects the plaintext password and verifies it against the stored hash, submitting the leaked hash itself will fail. If we had used unsalted SHA-256 instead, it is extremely fast to compute and identical passwords produce identical hashes, allowing attackers to crack passwords rapidly with GPUs or precomputed rainbow tables.

## 3. The JWT payload says `"role": "STUDENT"`. A student edits it to `ORGANISER` and sends it. Which line of code refuses it, and why?

It is refused in `api/src/auth/jwt-auth.guard.ts` at `await this.jwt.verifyAsync<JwtPayload>(token)` (which throws and is caught to throw `UnauthorizedException`). A JWT's signature is computed over its header and payload using the server's secret `JWT_SECRET`. Changing `"STUDENT"` to `"ORGANISER"` in the payload invalidates the signature, and without `JWT_SECRET` the student cannot produce a matching signature.

## 4. The Vue router guard already hides `/events/new` from students. Why must the API check the role again?

The Vue router guard runs in the user's browser, which the user completely controls—anyone can bypass the frontend UI by calling `POST /events` directly with `curl`, Postman, or browser DevTools using their JWT. Client-side route guards are only for user experience, not security. Real authorization must always be enforced on the server (`RolesGuard` and service ownership checks) on every request.

## 5. We keep the token in `localStorage`. What can an XSS attack do with it, and what would an `httpOnly` cookie change?

Because `localStorage` is readable by any JavaScript running on the page, an XSS (Cross-Site Scripting) attack can run `localStorage.getItem('campus-events-token')` and exfiltrate the user's JWT to an attacker's server, allowing them to impersonate the user. Storing the token in an `httpOnly` cookie prevents client-side JavaScript from reading the token directly, so XSS cannot steal it from storage. However, cookies are sent automatically by the browser on matching requests, so using them requires CSRF protections (such as `SameSite`).
