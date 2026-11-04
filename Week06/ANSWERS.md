# Week 6 Practice: A REST API with NestJS - Answers

### 1. `DELETE /events/2` returns 204 and the second call returns 404. Is DELETE still idempotent? Explain with what idempotent means.
Yes, `DELETE` is still idempotent. Idempotence in HTTP means that making multiple identical requests has the same intended effect on the server state as making a single request. Even though the status code changes from 204 (No Content) on the initial deletion to 404 (Not Found) on subsequent calls because the resource no longer exists, the resource remains deleted and no further state modification or side effect occurs.

### 2. The Vue app on port 5173 calls the API on port 3000. Which program blocks the response when CORS is not configured, and why can curl read it anyway?
The web browser blocks the response, not the backend server or the network. Browsers enforce the Same-Origin Policy (SOP) to shield users from unauthorized cross-origin data access, requiring matching `Access-Control-Allow-Origin` response headers before exposing response bodies to JavaScript scripts running on a different port or origin. In contrast, CLI tools like `curl` are HTTP clients without a browser rendering sandbox, so they do not evaluate or enforce SOP/CORS rules and can read the returned response directly.

### 3. EventsController never writes `new EventsService()`. Who creates the service, when, and how many are created?
The NestJS Inversion of Control (IoC) container creates `EventsService`. It instantiates the service automatically during application startup when resolving the dependency graph defined in `EventsModule`. By default, NestJS providers are singletons, meaning only one shared instance of `EventsService` is created and injected into all dependents (such as `EventsController` and `BookingsService`).

### 4. A client sends `{ "title": "Pitch Night", ..., "booked": 50 }`. Which line of code refuses it, and what would happen to booked without it?
The option `forbidNonWhitelisted: true` passed to `ValidationPipe` in `src/setup.ts` refuses the request with a 400 Bad Request error because `booked` is not a property declared on `CreateEventDto`. If `forbidNonWhitelisted: true` were omitted, `whitelist: true` would silently strip `booked` from the incoming payload; without `whitelist: true` as well, the extra `booked: 50` property would pass directly into the controller and potentially overwrite server-managed booking counts.

### 5. Why is the “not enough seats” rule in BookingsService and not in BookingsController or only in the Vue form?
Checking available seats is core business domain logic and a data integrity invariant that belongs strictly in the service layer (`BookingsService`), keeping the controller focused exclusively on HTTP routing and serialization. Furthermore, validating only in the Vue form is insufficient because client-side checks can be easily bypassed by external clients, API tools, or curl. Placing the rule in `BookingsService` guarantees that capacity limits are always enforced consistently on the server before mutating event state.
