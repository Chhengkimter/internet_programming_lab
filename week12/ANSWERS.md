# Week 12 Practice: Live Seats and Notifications — Answers

## 1. Compare polling, Server-Sent Events and WebSockets for the live seat count. Which would you pick if you could not install socket.io, and why?

Polling repeatedly sends HTTP requests on a timer, which wastes bandwidth and adds delay between updates. Server-Sent Events (SSE) keep one standard HTTP connection open for one-way server-to-client pushes, while WebSockets open a full-duplex connection for two-way communication. Without `socket.io`, I would pick Server-Sent Events because browsers only need to *receive* live seat counts (changes still go over normal HTTP), and `EventSource` is built into the browser with automatic reconnection and zero extra dependencies.

## 2. Data is still changed only with HTTP requests. The socket only announces changes. Give two reasons for this design.

Keeping mutations on HTTP lets us reuse the existing REST architecture—validation pipes, auth guards, rate limiting, status codes, Swagger documentation, and e2e tests—without duplicating every rule inside WebSocket handlers. It also guarantees a clean source of truth: the database transaction commits first and returns a clear success or error response to the caller, and only then does the socket broadcast the committed result to everyone else.

## 3. A forged token connects as anonymous. Which messages does it get, and which can it never get?

A client connecting with a forged token fails `jwt.verifyAsync`, so it is never joined to any `user:<id>` room and stays connected as an anonymous client. It still receives public broadcast events sent with `this.server.emit('seats', ...)`, such as live seat count updates. It can never receive personal notifications sent via `this.server.to('user:<id>').emit('notification', ...)`, because it is not in that user's room.

## 4. The API runs on two servers behind a load balancer. Dara's booking is handled by server 1, and the organiser's socket is connected to server 2. What goes wrong, and what is the usual fix?

Each server only tracks the Socket.IO connections attached to its own memory, so when server 1 calls `this.realtime.seatsChanged(...)` or `notify(...)`, the organiser connected to server 2 never receives the message. The usual fix is to attach a shared pub/sub adapter (such as the Socket.IO Redis adapter) so that emitted events are published to a central broker and delivered to sockets connected to every server instance.

## 5. The server restarts at 10:59 and the 11:00 reminder job never runs. What happens to the reminders? How would a job queue help?

With an in-memory `@Cron` schedule, the missed 11:00 run is lost completely; when the job next runs at 12:00, events from the previous 23–24 hour window have already slipped past the filter, so those students never receive their reminder. A durable job queue (backed by Redis or Postgres, or storing a `reminderSentAt` timestamp in the database) persists pending or scheduled jobs across restarts, ensuring missed reminders are picked up and retried instead of silently dropped.
