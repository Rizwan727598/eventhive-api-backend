# EventHive API

Backend API for EventHive, an event and ticket booking platform. Organizers create and manage events, and attendees browse, search and book tickets. Seat counts stay correct automatically when tickets are booked or cancelled.

- **Live API:** https://eventhive-api-backend.vercel.app/
- **Interview video:** https://drive.google.com/file/d/1f_ip21JxYMpAKk2ST-tVXa6WcWiUBhzr/view?usp=sharing

## Stack

- Node.js 22.x / 24.x (LTS)
- Express 5 and TypeScript (strict mode)
- PostgreSQL (Neon) with the native `pg` driver, raw parameterized SQL, no ORM
- bcrypt for password hashing
- jsonwebtoken for authentication
- Zod for request validation

## Features

- Signup and login with JWT authentication
- Two roles: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event list with case-insensitive search on title and description
- Ticket booking with seat validation and automatic price calculation
- Booking history and booking cancellation, with seats returned to the event
- Booking and cancelling run inside database transactions, so seats never go wrong
- Centralized error handling with a custom `AppError` class
- Database rules enforced with `CHECK`, `UNIQUE`, `NOT NULL` and foreign keys
- `updated_at` refreshed automatically by a database trigger

## Project structure

```text
src/
  app.ts                  Express app, middleware and routes
  server.ts               Database check, table setup and server start
  config/
    env.ts                Loads and checks environment variables
    db.ts                 pg Pool and table creation
  middleware/
    auth.middleware.ts    Token check and role check
    error.middleware.ts   Central error handler
    notFound.ts           Unknown route handler
    validateRequest.ts    Zod body validation
  utils/                  AppError, sendResponse, parseId
  types/                  Roles and Express Request type
  modules/
    auth/                 Signup and login
    event/                Event CRUD and search
    booking/              Booking, booking history and cancel
```

Each module follows `route → controller → service`.

## Environment variables

Create a `.env` file in the project root (see `.env.example`):

```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=verify-full
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
PORT=7000
```

The server won't start if any of these is missing, and it tells you which one.

## Local setup

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```
2. Create a PostgreSQL database (for example on Neon) and put its URL in `.env`.
3. Start the server:
   ```bash
   npm run dev
   ```
   The tables and triggers are created automatically on start. The API runs at `http://localhost:7000`.

## Scripts

| Command         | Purpose                       |
| :-------------- | :---------------------------- |
| `npm run dev`   | Run with tsx in watch mode    |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start`     | Run the compiled server       |

## Authentication

- Log in to get a token. Send it in the `Authorization` header on protected routes.
- Both formats work: `Authorization: Bearer <token>` and `Authorization: <token>`.
- A missing, invalid or expired token returns `401`. A valid token with the wrong role returns `403`.
- Token payload: `{ "id": <user id>, "role": "<role>" }`.

## Response format

**Success**

```json
{ "success": true, "message": "Operation description", "data": {} }
```

**Validation error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

**Other errors**

```json
{ "success": false, "message": "Insufficient available seats for this event" }
```

## API endpoints

Base URL: `/api/v1`

| #   | Method | Route                  | Access                | Success |
| :-- | :----- | :--------------------- | :-------------------- | :------ |
| 1   | POST   | `/auth/signup`         | Public                | 201     |
| 2   | POST   | `/auth/login`          | Public                | 200     |
| 3   | POST   | `/events`              | Organizer             | 201     |
| 4   | GET    | `/events`              | Public                | 200     |
| 5   | GET    | `/events/:id`          | Public                | 200     |
| 6   | PATCH  | `/events/:id`          | Event owner           | 200     |
| 7   | DELETE | `/events/:id`          | Event owner           | 200     |
| 8   | POST   | `/bookings`            | Attendee or organizer | 201     |
| 9   | GET    | `/bookings`            | Any logged-in user    | 200     |
| 10  | PATCH  | `/bookings/:id/cancel` | Booking owner         | 200     |

### 1. Signup

`POST /api/v1/auth/signup`

`role` is optional (`attendee` or `organizer`) and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation · `409` email already registered

### 2. Login

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation · `401` invalid email or password

### 3. Create event

`POST /api/v1/events` · Organizer only

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

**201**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

`organizer_id` comes from the token, and `available_seats` starts equal to `total_seats`.

**Errors:** `400` validation · `401` missing/invalid token · `403` not an organizer

### 4. Get all events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · Public

`search` is optional and matches part of the title or description, case-insensitive. Results are newest first.

**200**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

No results return `200` with `"data": []`.

### 5. Get single event

`GET /api/v1/events/:id` · Public

**200**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

### 6. Update event

`PATCH /api/v1/events/:id` · Organizer who created the event

Send at least one of: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**200**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Seat rule:** when `total_seats` changes, `available_seats = new total_seats − confirmed tickets sold`. If that would be negative, the request is rejected with `400`. A price change only affects future bookings.

**Errors:** `400` validation / empty body / total below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete event

`DELETE /api/v1/events/:id` · Organizer who created the event

**200**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

An event with confirmed bookings can't be deleted. Cancelled bookings are removed with the event.

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book tickets

`POST /api/v1/bookings` · Attendee or organizer

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**201**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

`total_price = event price × tickets_booked`, and `available_seats` goes down by `tickets_booked`.

**Errors:** `400` validation / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. Get my bookings

`GET /api/v1/bookings` · Any logged-in user (returns only their own bookings, newest first)

**200**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

No bookings return `200` with `"data": []`.

**Errors:** `401` missing/invalid token

### 10. Cancel booking

`PATCH /api/v1/bookings/:id/cancel` · User who owns the booking

**200**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

The cancelled tickets are added back to the event's `available_seats`.

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## Status codes

| Code | Meaning                                      |
| :--- | :------------------------------------------- |
| 200  | Successful GET, PATCH or DELETE              |
| 201  | Resource created                             |
| 400  | Validation error or business rule failed     |
| 401  | Missing, invalid or expired token            |
| 403  | Wrong role, or not the owner                 |
| 404  | Resource not found                           |
| 409  | Duplicate email or booking already cancelled |
| 500  | Unexpected server error                      |

## Deployment

- **Database:** Neon PostgreSQL
- **Backend:** Render
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Node version: 22 or 24
  - Environment: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`
