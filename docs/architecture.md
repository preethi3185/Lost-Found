# FindIt architecture

## Request flow

```text
React pages and shared components
  -> AuthContext + item/claim/admin services
  -> Axios (VITE_API_URL, Bearer token)
  -> Express /api routes
      /auth/*   -> User model
      /items/*  -> Item model + optional Multer image upload
      /claims/* -> Claim model + Item/User models
      /admin/*  -> User/Item/Claim models (admin-only)
  -> MongoDB
```

The Vite frontend is served separately from Express. Axios uses `VITE_API_URL` (default `http://localhost:5000/api`) and reads the JWT from local storage. A `401` clears the token and redirects to login. `AuthContext`, `ProtectedRoute`, and `AdminRoute` manage frontend session and navigation state; the backend independently authenticates and authorizes every protected request.

## Implemented backend

- `server.js` configures CORS, JSON parsing, request logging, health, static item images, and mounts auth, item, claim, and admin routes.
- Auth routes register and log in users, issue JWTs, and provide `/auth/me`. Registration always assigns `user`; admin access must be provisioned outside public registration.
- Shared middleware provides bearer-token verification, admin-only authorization, request validation, Multer image parsing, and JSON errors.
- Item APIs create, list, search, filter, paginate, retrieve, update, remove, and flag reports. Poster IDs come from the verified user, never the request body. Public item responses select poster name only.
- Category and location filters are exact to their validated category or case-insensitive substring respectively. Title/description search is case-insensitive and escapes regular-expression metacharacters.
- Claim APIs validate item and claimant eligibility, enforce one pending claim per user/item, scope claim views to participants, and expose finder contact only to a claimant after approval.
- Claim approval runs in a MongoDB transaction: it changes the item to `resolved`, approves the selected claim, and rejects other pending claims for that item. Atlas supports transactions; standalone MongoDB deployments may not.
- Admin routes return aggregate counts and moderation lists and permit only admins to update report status or clear flags. Admin deletion is a soft removal (`removed`), preserving references and audit history.

## Data models

- **User:** name, unique lowercase email, bcrypt-hashed password, and role (`user` or `admin`). Password is excluded from normal queries and API responses.
- **Item:** title, description, category, `lost`/`found` type, location, event date, `imageUrl`, legacy `images`, moderation flag, poster, timestamps, and status. New reports use `active`; workflows use `resolved` and `removed`. Legacy `open`, `claimed`, and `returned` values remain accepted for existing data.
- **Claim:** item, claimant, message, required identifying details, optional supporting information, timestamps, and `pending`, `approved`, `rejected`, or `cancelled` status. A partial unique index applies to `(item, claimedBy)` only while status is `pending`, allowing a cancelled or rejected claim to be resubmitted.

If a database already has the earlier unconditional unique index `item_1_claimedBy_1`, inspect and replace that index with the pending-only partial index before relying on resubmission. Do not drop indexes on a production database without checking its data and deployment plan.

## Image handling

The existing frontend submits the file under multipart field `image`. Multer stores it in memory only up to the 2 MB cap; the API checks the declared MIME type and file signature for JPEG, PNG, or WebP before writing it. A cryptographically random filename and MIME-derived extension are used. The runtime file is stored in `backend/uploads/items` and served only under `/uploads/items`, with directory listing disabled and `X-Content-Type-Options: nosniff`. The upload directory is ignored by Git. Images are optional.

## Frontend integration

- `src/services/`: Axios client and auth, item, claim, and admin API wrappers.
- `src/pages/BrowsePage.jsx`: categories, text search, filters, pagination, and empty/error/loading states.
- `src/pages/ItemDetailPage.jsx` and `ItemForm.jsx`: item details, claims, report, edit, image, and flag actions.
- `src/pages/DashboardPage.jsx`: own reports, submitted claims, and received claims.
- `src/pages/ClaimDetailPage.jsx`: claim review/cancellation and approved contact display.
- `src/pages/AdminDashboardPage.jsx`: admin summary, claims, user list, report moderation, and flagged filter.
- `src/utils/apiData.js`: response-envelope handling and server error messages.

## Verification boundary

The automated backend suite exercises HTTP routes and middleware with mocked model persistence. It includes the five auth tests and item, search, upload, claim, dashboard, and admin cases. Frontend lint and production build pass. No live Atlas/Postman run or complete browser journey against a configured database has been performed; see [test-cases.md](./test-cases.md).
