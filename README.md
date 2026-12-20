# FindIt — Lost & Found Portal

FindIt is a MERN lost-and-found portal. Community members can publish lost or found reports, search and filter the board, upload item photos, submit claims, and track their reports. Owners and admins can review claims; admins can moderate reports.

## Features

- JWT registration, login, and current-user session endpoint.
- Paginated, newest-first item browsing with text, type, category, and location filters.
- Authenticated report creation, owner/admin editing, soft removal, and report flagging.
- Optional JPEG, PNG, and WebP uploads (2 MB maximum).
- Claim submission, owner/admin review, cancellation, and user dashboard lists.
- Admin summary, users, items, claims, flag filtering, and moderation.
- Responsive React pages with loading, validation, success, and API error states.

## Technologies

- Frontend: React, Vite, React Router, Axios, plain CSS.
- Backend: Node.js, Express, Mongoose, MongoDB, Multer, bcryptjs, JSON Web Tokens.

## Architecture

See [docs/architecture.md](./docs/architecture.md) for API flows, authorization rules, data models, and storage behavior.

## Folder structure

```text
backend/
  config/       MongoDB connection
  controllers/  Auth, item, claim, and admin handlers
  middleware/   Auth, validation, image upload, and error handling
  models/       User, Item, and Claim schemas
  routes/       Auth, item, claim, and admin APIs
  tests/        Mock-persistence HTTP and auth tests
  uploads/      Runtime item images (ignored by Git)
  utils/        Shared categories, errors, and token helpers
frontend/
  src/
    components/ Shared UI components and forms
    context/    Authentication state
    pages/      Public, user, and admin screens
    services/   Axios API and endpoint services
    utils/      Response helpers and categories
docs/
  architecture.md
  code0-usage-log.md
  test-cases.md
```

## Data models

- **User:** name, unique lowercase email, hashed password, and role (`user` or `admin`).
- **Item:** title, description, category, type (`lost` or `found`), location, event date, optional image URL, moderation flag, poster, and status. New reports use `active`; `resolved` and `removed` are used by claim and moderation flows. Legacy `open`, `claimed`, and `returned` values remain in the schema for existing records.
- **Claim:** item, claimant, message, identifying details, optional supporting information, and status (`pending`, `approved`, `rejected`, or `cancelled`). A partial unique index prevents more than one pending claim per user/item pair.

## API endpoints

All routes are mounted under `/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Register a user (role is always `user`) |
| POST | `/auth/login` | Public | Login and receive a JWT |
| GET | `/auth/me` | Signed in | Read the current user |
| GET | `/items` | Public | Paginated active reports; accepts `page`, `limit`, `search`, `type`, `category`, and `location` |
| GET | `/items/categories` | Public | List valid item categories |
| GET | `/items/:id` | Public | Read a report |
| GET | `/items/mine` | Signed in | List the signed-in user's reports |
| POST | `/items` | Signed in | Create a report; accepts JSON or multipart form data with optional `image` |
| PATCH | `/items/:id` | Owner/admin | Edit report fields and optionally replace its image |
| DELETE | `/items/:id` | Owner/admin | Soft-remove a report |
| POST | `/items/:id/flag` | Signed in | Flag another user's report for review |
| POST | `/claims` | Signed in | Submit a claim for an active found item |
| GET | `/claims/mine` | Signed in | List submitted claims |
| GET | `/claims/received` | Signed in | List claims for the user's reports |
| GET | `/claims/:id` | Claimant, report owner, or admin | Read claim details |
| PATCH | `/claims/:id/review` | Report owner/admin | Approve or reject a pending claim |
| PATCH | `/claims/:id/cancel` | Claimant | Cancel a pending claim |
| GET | `/admin/summary` | Admin | Read user, report, claim, and flag counts |
| GET | `/admin/users` | Admin | List community users |
| GET | `/admin/items` | Admin | List reports; accepts `flagged=true` |
| GET | `/admin/claims` | Admin | List claims |
| PATCH | `/admin/items/:id/status` | Admin | Set item status and/or clear its flag |

Item removal and admin deletion use the `removed` status; records are not hard-deleted. Approving a claim resolves its found item and rejects other pending claims for that item. Finder contact is returned only to the claimant after approval.

Uploaded images are stored under `backend/uploads/items` with generated filenames and are served from `/uploads/items`. Only JPEG, PNG, and WebP content signatures are accepted; the upload directory is not a general static-file root.

## Setup

### Prerequisites

- Node.js 20.19 or newer and npm.
- A MongoDB connection for running the server.

### Backend (PowerShell)

From the repository root, open a terminal and run:

```powershell
Set-Location .\backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend/.env` locally with your MongoDB URI and a long random JWT secret. Then start the API:

```powershell
npm run dev
```

The API listens on port `5000` by default. `npm start` runs it without nodemon.

### Frontend (a second terminal opened at the repository root)

```powershell
Set-Location .\frontend
npm install
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

The frontend defaults to `http://localhost:5000/api`; set `VITE_API_URL` in `frontend/.env.local` to override it.

### Environment variables

Backend: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`.

Frontend: `VITE_API_URL`.

Never commit `.env` or `.env.local`. The example files must contain placeholders only. Registration intentionally cannot assign admin privileges; provision admin access through a trusted database/admin process.

## Tests and verification

From the repository root:

```powershell
Set-Location .\backend
npm test

Set-Location ..\frontend
npm run lint
npm run build
```

The verified backend suite has 18 tests, including the five existing authentication tests. Route tests use mocked persistence; they do not prove connectivity to a live Atlas database. Frontend lint and production build pass. See [docs/test-cases.md](./docs/test-cases.md) for the test matrix and remaining live-environment checks.

## Completed and pending

**Implemented:** Modules 1–8: item management, search/categories, image uploads, claims, user dashboard APIs, admin APIs, frontend integration, backend tests, and documentation.

**Still to verify in the target environment:** live MongoDB/Atlas connectivity and index migration, Postman or browser workflows against that database, and deployment-specific CORS/upload storage configuration. No Code0 usage was fabricated; see [docs/code0-usage-log.md](./docs/code0-usage-log.md).
