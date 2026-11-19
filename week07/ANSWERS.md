# Week 7 Practice: PostgreSQL and Prisma - Answers

### 1. Why does Booking have an `eventId` column but Event has no `bookingIds` column? Where is the “many” side of a 1-N relation stored?
In a relational database, each column should hold a single atomic value rather than a variable-length array of IDs, so `Event` does not store a `bookingIds` column. Instead, the foreign key (`eventId`) is always stored on the “many” side of a 1-N relationship (`Booking`), because each booking belongs to exactly one event. The `bookings Booking[]` field in `Event` only exists at the Prisma level to let you query related bookings cleanly, and PostgreSQL enforces the link through the foreign key column on `Booking`.

### 2. `booked` repeats information we could compute with `COUNT` and `SUM` over bookings. Why keep it, and what must the code do so it never becomes wrong?
Keeping `booked` directly on `Event` is a denormalization that avoids running a `JOIN` and `SUM(seats)` across the `Booking` table every time we list events or check seat availability, making reads much faster and simpler. To prevent `booked` from ever drifting out of sync with the actual rows in `Booking`, every operation that creates or deletes a booking must update `Event.booked` inside the same atomic database transaction (`$transaction`) and use a conditional update so concurrent writes cannot overbook or leave stale totals.

### 3. What is the difference between `prisma migrate dev` and `prisma generate`? Which one changes the database?
`prisma migrate dev` compares `schema.prisma` against the database, generates a versioned SQL migration file in `prisma/migrations`, and executes that SQL to update the actual database tables and constraints. `prisma generate` never touches the database; it only reads `schema.prisma` and regenerates the TypeScript Prisma Client code in `src/generated/prisma` so your application has up-to-date types and query methods. Therefore, only `prisma migrate dev` changes the database.

### 4. A page lists 20 events with their bookings. One version runs 1 query, another runs 21. Name the problem and show how `include` fixes it.
This is the **N+1 query problem**, where the app runs 1 query to fetch all 20 events and then loops through them to run 1 extra query per event (`20` additional queries) to fetch each event's bookings. In Prisma, passing `include: { bookings: true }` to `findMany` fixes it by telling Prisma to load the events and all of their related bookings eagerly instead of querying per event:
```ts
const events = await this.prisma.event.findMany({
  include: { bookings: true },
  orderBy: { startsAt: 'asc' },
});
```

### 5. Two students book the last seat at the same moment. Explain step by step why the read-check-update version can sell two seats and why the conditional `updateMany` cannot.
In the read-check-update version, both transactions run `findUnique` at the same time and both read `booked = 29` (for capacity 30), so both pass the JavaScript check `29 + 1 <= 30` and both proceed to increment `booked` and create a booking, ending with `booked = 31` (overbooked by 1 seat). With conditional `updateMany` (`where: { id: eventId, booked: { lte: event.capacity - dto.seats } }`), PostgreSQL locks the `Event` row when the first `UPDATE` runs; the second transaction must wait for the first to commit, and PostgreSQL then re-evaluates the `WHERE` condition against the newly committed value (`booked = 30`), which fails the `booked <= 29` check and returns `count: 0` so the second booking is rejected with `409 Conflict`.
