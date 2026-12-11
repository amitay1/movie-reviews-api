# Movie Reviews API

REST API for a movie catalog with user reviews and ratings.
Built with **Node.js, Express, TypeScript, MongoDB (Mongoose), JWT** and documented with **Swagger**.

> Course: Advanced Topics in AI Systems & Web Applications (Dr. Menashe Eliav) — Assignment 1

## Demo video

[▶ Download / watch the demo (MP4, 1:23)](https://github.com/amitay1/movie-reviews-api/raw/main/docs/demo.mp4) — the test suite running, then a full Swagger walkthrough: register, authorize with the JWT, add a movie, two users review it, the movie shows `reviewCount` and `averageRating`, search by genre, and the business rules (second review → 409, editing someone else's movie → 403).

## Features

| Area | What it does |
|---|---|
| Movies | Add, edit, delete, search (title / genre / director / actor / year, paginated), view details |
| Movie details | Every movie returns `reviewCount` and `averageRating` |
| Reviews | Add, edit, delete, list per movie; numeric rating (1–10) + free text |
| Users | Register, log in (JWT), view own profile; roles `user` / `admin` |

## Design decisions (details the assignment left open)

| Question | Decision | Why |
|---|---|---|
| Which actions need login? | Reading is public. Creating, editing and deleting require a JWT. | A public catalog should be browsable; writes must be attributable. |
| Who may edit/delete? | The creator of the movie/review, or an `admin`. | Prevents users from changing each other's content. |
| Is the creator stored? | Yes, `createdBy` on movies and `userId` on reviews. | Needed for the ownership rule above. |
| Multiple reviews per user? | One review per user per movie (409 on a second). Enforced in the service **and** by a unique DB index. | Keeps the average rating fair. |
| Deleting a movie with reviews? | Its reviews are deleted too. | Orphan reviews have no meaning. |
| Becoming admin? | Not via the API. Registration always creates `user`; admins are promoted in the DB. | Avoids privilege escalation through the public API. |
| Rating precision | Average is rounded to 1 decimal; `null` when there are no reviews. | Clear distinction between "no reviews" and a 0 score. |
| Login errors | Same 401 for unknown email and wrong password. | Does not reveal which emails are registered. |

## Architecture

```
src/
├── app.ts               # Composition root: repositories → services → controllers → routes
├── server.ts            # Connects to MongoDB and starts the HTTP server
├── config/              # Environment configuration
├── routes/              # URL → middleware → controller (access rules live here)
├── controllers/         # HTTP layer only: read request, call service, send response
├── services/            # Business logic and permissions (no Express, no Mongoose)
├── repositories/
│   ├── interfaces.ts    # Data-access contracts
│   ├── mongo/           # MongoDB implementation (Mongoose)
│   └── memory/          # In-memory implementation (used by unit/API tests)
├── models/              # Domain types + Mongoose schemas
├── validation/          # zod schemas for every request body / query
├── middleware/          # JWT auth, validation, central error handler
├── errors/AppError.ts   # Typed HTTP errors
└── docs/openapi.ts      # Swagger / OpenAPI 3 spec
```

- **Separation of concerns:** each layer has one job. Services know nothing about HTTP or MongoDB.
- **Dependency inversion:** services depend on repository *interfaces*. The real app injects the Mongo repositories; tests inject in-memory ones. Swapping the database means writing one new repository folder.
- **Validation** happens at the edge (zod), **errors** are thrown as `AppError` and turned into JSON in one place.

## Getting started

Requirements: Node.js 20+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
npm install
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm run dev               # http://localhost:3000
```

- Swagger UI: <http://localhost:3000/api-docs>
- Raw OpenAPI JSON: <http://localhost:3000/api-docs.json>
- Health check: <http://localhost:3000/health>

Production build: `npm run build && npm start`

## API overview

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Register, returns `{ user, token }` |
| POST | `/api/auth/login` | – | Log in, returns `{ user, token }` |
| GET | `/api/auth/me` | ✔ | Current user |
| GET | `/api/movies` | – | Search/list: `title, genre, director, actor, year, page, limit` |
| POST | `/api/movies` | ✔ | Add a movie |
| GET | `/api/movies/:id` | – | Details + `reviewCount` + `averageRating` |
| PUT | `/api/movies/:id` | owner/admin | Update a movie |
| DELETE | `/api/movies/:id` | owner/admin | Delete a movie and its reviews |
| GET | `/api/movies/:movieId/reviews` | – | Reviews of a movie (newest first, paginated) |
| POST | `/api/movies/:movieId/reviews` | ✔ | Add a review (once per user) |
| GET | `/api/reviews/:id` | – | Get a review |
| PUT | `/api/reviews/:id` | author/admin | Update a review |
| DELETE | `/api/reviews/:id` | author/admin | Delete a review |

Send the token as `Authorization: Bearer <token>`.

Status codes: `200/201/204` success · `400` validation · `401` not logged in / bad token · `403` not the owner · `404` not found · `409` duplicate.

## Tests (TDD)

```bash
npm test                  # everything
npm run test:unit         # services + validation (in-memory repositories)
npm run test:api          # HTTP endpoints with supertest (in-memory repositories)
npm run test:integration  # full flow against a real MongoDB (mongodb-memory-server)
npm run test:coverage
```

| Level | Files | What is covered |
|---|---|---|
| Unit | `tests/unit/*` | Auth (hashing, JWT, duplicates), movie search/stats/permissions/cascade, review rules, validation |
| API | `tests/api/*` | Every endpoint: success, 400, 401, 403, 404, 409, malformed JSON, Swagger spec |
| Integration | `tests/integration/*` | Mongo repositories, rating aggregation, unique index, invalid ObjectIds, cascade delete |

The integration suite downloads a MongoDB binary on its first run (needs internet once).

Workflow used: each feature started with a failing test (red), then the minimal code to pass (green), then refactoring with the tests as a safety net.

## AI usage statement

This course permits full AI use. Parts of the code, tests and documentation were produced with an AI coding assistant, then reviewed, run and verified by the team. All tests pass locally.
