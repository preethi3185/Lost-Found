# FindIt – Detailed Development Task Plan

Companion to `FindIt_Project_Specification.md`. Work top to bottom. Tick a box only when the step is done **and** checked.

**Hard deadline:** before 22 December 2026. Target finishing and sending on **21 December**, leaving 22 Dec only as a buffer.

---

## 0. Working rules

1. Commit after every finished task with a clear message (`feat: add item model`, `fix: duplicate claim check`). A steady commit history shows genuine development.
2. Use **Code0** in VS Code while you work (it is mandatory). After each Code0 session, write a short note in `docs/code0-usage-log.md` right away, while you remember it. You need only 3-5 entries, but they must be real.
3. Never paste code you cannot explain. After accepting any suggestion, read it line by line and test it.
4. Backend first, test with Postman/Thunder Client, then frontend.
5. Never commit `.env`. Check `git status` before every commit.

### Suggested time plan

| When | Goal |
|---|---|
| Sun 20 Dec evening | Phases 1-3 (setup, models, auth) |
| Mon 21 Dec morning | Phases 4-5 (items, claims) + backend tests |
| Mon 21 Dec afternoon | Phase 6-7 (frontend + integration) |
| Mon 21 Dec evening | Phases 8-10 (testing, docs, GitHub, email) |
| Tue 22 Dec | Buffer only. Do not plan work here. |

If time runs short, follow the priority order in Section 17 of the specification. Admin dashboard and pagination are the first things to cut.

---

## Phase 1 – Project setup (about 45 min)

### 1.1 Prerequisites
- [ ] `node -v` (v18+), `npm -v`, `git --version` all work.
- [ ] VS Code installed; **Code0 extension installed and signed in** (extension id `frigga.code0`).
- [ ] MongoDB ready: either local MongoDB or a free MongoDB Atlas cluster (copy the connection string; allow your IP under Network Access).
- [ ] Postman or Thunder Client installed.

### 1.2 Create the repository
- [ ] Create folder `FindIt` and run `git init`.
- [ ] Create a **public** repository on GitHub named `FindIt` (or `findit-lost-and-found`) and add it as `origin`.
- [ ] Create `.gitignore` containing at least:
  ```
  node_modules/
  .env
  *.env.local
  backend/uploads/*
  !backend/uploads/.gitkeep
  dist/
  .DS_Store
  ```
- [ ] Create folders: `backend/`, `frontend/`, `docs/`.

### 1.3 Backend initialisation
- [ ] `cd backend && npm init -y`
- [ ] Install: `npm i express mongoose dotenv cors bcryptjs jsonwebtoken multer express-validator morgan`
- [ ] Install dev: `npm i -D nodemon`
- [ ] In `package.json` add scripts: `"start": "node server.js"`, `"dev": "nodemon server.js"`.
- [ ] Create folders `config, controllers, middleware, models, routes, utils, uploads` and put an empty `uploads/.gitkeep`.
- [ ] Create `backend/.env.example`:
  ```
  PORT=5000
  MONGODB_URI=your_mongodb_connection_string
  JWT_SECRET=replace_with_a_long_random_secret
  JWT_EXPIRES_IN=1d
  CLIENT_URL=http://localhost:5173
  ```
- [ ] Copy it to `.env` and fill in real values (this file stays uncommitted).

### 1.4 Frontend initialisation
- [ ] `npm create vite@latest frontend -- --template react`
- [ ] `cd frontend && npm i axios react-router-dom`
- [ ] Create folders under `src/`: `components, context, hooks, pages, services, utils`.
- [ ] Create `frontend/.env.example` with `VITE_API_URL=http://localhost:5000/api` and copy to `.env`.

### 1.5 Checkpoint
- [ ] `npm run dev` runs in `frontend` (page loads on port 5173).
- [ ] First commit and push: `chore: initial project structure`.

---

## Phase 2 – Backend core and models (about 1 hr)

### 2.1 Server and database
- [ ] `config/db.js`: export an async `connectDB()` that calls `mongoose.connect(process.env.MONGODB_URI)`, logs success, and exits the process on failure.
- [ ] `server.js`: load dotenv, create the Express app, add `cors({ origin: process.env.CLIENT_URL })`, `express.json()`, `morgan('dev')`, serve `/uploads` statically, mount routes under `/api`, add a `GET /api/health` route returning `{ success: true, message: "OK" }`, then 404 handler and error middleware, then `connectDB()` and `app.listen`.
- [ ] **Test:** `GET http://localhost:5000/api/health` returns 200 in Postman; terminal shows "MongoDB connected".

### 2.2 Models
- [ ] `models/User.js`: `name` (required, trim), `email` (required, unique, lowercase, trim, regex), `password` (required, minlength 6, `select: false`), `role` (enum `user|admin`, default `user`), timestamps.
- [ ] `models/Item.js`: `title`, `description`, `type` (enum `lost|found`), `category` (enum list, e.g. Electronics, Wallets & Bags, Keys, Documents & IDs, Clothing, Jewellery, Pets, Other), `location`, `eventDate` (not in future), `imageUrl`, `status` (enum `active|resolved|removed`, default `active`), `isFlagged` (default false), `postedBy` (ref User, required), timestamps.
  - Indexes: `{ type: 1, category: 1, status: 1, createdAt: -1 }` and a text index on `title` and `description`.
- [ ] `models/Claim.js`: `item` (ref Item), `claimedBy` (ref User), `message`, `identifyingDetails`, `supportingInfo`, `status` (enum `pending|approved|rejected|cancelled`, default `pending`), `reviewedBy`, `reviewedAt`, timestamps.
  - Index: `{ item: 1, claimedBy: 1, status: 1 }`.
- [ ] Create `utils/categories.js` exporting the category list so the model, validator and frontend dropdown agree.

### 2.3 Error handling
- [ ] `utils/AppError.js` (class with `statusCode`) or a simple helper to throw errors with a status.
- [ ] `utils/asyncHandler.js` wrapping async controllers so errors reach the error middleware.
- [ ] `middleware/errorMiddleware.js`: `notFound` and `errorHandler` returning `{ success:false, message }`. Handle: Mongoose `ValidationError` (400), duplicate key `11000` (400/409), `CastError` for bad ObjectId (400), JWT errors (401), Multer errors (400). Hide stack traces when `NODE_ENV=production`.
- [ ] `middleware/validate.js`: reads `validationResult` from express-validator and returns 400 with the first (or all) messages.

### 2.4 Checkpoint
- [ ] Models load without errors; server starts; commit `feat: models and error handling`.

---

## Phase 3 – Authentication (about 1 hr)

### 3.1 Controller and routes
- [ ] `authController.register`: check duplicate email, hash password with bcrypt (salt rounds 10), create user, return user (without password) and token. Never accept `role` from the request body.
- [ ] `authController.login`: find user with `.select('+password')`, compare with bcrypt, return the same generic message `Invalid email or password` for both unknown email and wrong password.
- [ ] `authController.getMe`: return the logged-in user.
- [ ] `utils/generateToken.js`: `jwt.sign({ id }, JWT_SECRET, { expiresIn })`.
- [ ] `routes/authRoutes.js` with express-validator rules: name required, email valid, password min 6.

### 3.2 Middleware
- [ ] `middleware/authMiddleware.js` (`protect`): read `Authorization: Bearer <token>`, verify, load user (without password), reject with 401 if missing/invalid/expired or if user no longer exists, set `req.user`.
- [ ] `middleware/adminMiddleware.js`: allow only `req.user.role === 'admin'`, else 403.
- [ ] Add an optional `optionalAuth` middleware if public item detail needs to know who is viewing.

### 3.3 Create an admin user
- [ ] Register a normal user via API, then change `role` to `admin` in MongoDB Compass/Atlas manually (or write a small seed script `utils/seedAdmin.js` reading credentials from `.env`; do not hard-code them).

### 3.4 Test in Postman (record results for `docs/test-cases.md`)
- [ ] Register valid user -> 201, no password in response.
- [ ] Register same email again -> 400/409.
- [ ] Register with missing name / bad email / short password -> 400 with clear message.
- [ ] Login valid -> 200 with token.
- [ ] Login wrong password -> 401.
- [ ] `GET /auth/me` with token -> 200; without token -> 401; with garbage token -> 401.
- [ ] Check the stored password in the database is a bcrypt hash.
- [ ] Commit `feat: authentication`.

---

## Phase 4 – Item management (about 1.5 hrs)

### 4.1 Upload middleware
- [ ] `middleware/uploadMiddleware.js` with Multer disk storage into `uploads/`, unique filenames (timestamp + random), `fileFilter` allowing only `image/jpeg`, `image/png`, `image/webp`, and `limits: { fileSize: 2 * 1024 * 1024 }`.

### 4.2 Controller
- [ ] `createItem`: set `postedBy = req.user._id` (never from body), set `imageUrl` if a file exists, force `status = 'active'`. Reject future `eventDate`.
- [ ] `getItems`: only `status: 'active'`; support `type`, `category`, `location` (case-insensitive regex, **escape user input**), `search` (title/description), `page` (default 1), `limit` (default 10, max 50), sort newest first. Return `data`, `page`, `totalPages`, `total`.
- [ ] `getItemById`: validate id; hide `removed` items from non-owners/non-admins; populate `postedBy` with **name only** (no email).
- [ ] `getMyItems`: all of the user's items, any status.
- [ ] `updateItem`: owner or admin only; block editing `postedBy`, `status`, `isFlagged` through this route; allow replacing the image.
- [ ] `deleteItem`: owner or admin only; soft-remove by setting `status = 'removed'`. Decide whether this also cancels pending claims (recommended: yes).
- [ ] `flagItem`: authenticated user sets `isFlagged = true`.

### 4.3 Routes
- [ ] `routes/itemRoutes.js`: define `GET /mine` **before** `GET /:id`. Apply `protect`, upload middleware and validators where needed.

### 4.4 Validation rules
- [ ] title 3-100 chars, description 10-1000 chars, type in `lost|found`, category in list, location required, eventDate valid and not in the future.

### 4.5 Test in Postman
- [ ] Create lost item and found item (with and without image).
- [ ] Missing title -> 400. Invalid category -> 400. Future date -> 400.
- [ ] Upload a `.pdf` or `.txt` -> rejected. Upload an image larger than 2 MB -> rejected.
- [ ] List with each filter and with `search=wallet`; combine filters; page 2; no matches returns an empty array (not an error).
- [ ] Item details for valid id, invalid id (400), non-existent id (404).
- [ ] User B tries to edit/delete user A's item -> 403. Admin can.
- [ ] `GET /items/mine` returns only own items.
- [ ] Commit `feat: item management`.

---

## Phase 5 – Claim management (about 1.5 hrs)

### 5.1 Controller logic (`claimController.js`)
- [ ] `createClaim` (`POST /claims`, body: `itemId`, `message`, `identifyingDetails`, `supportingInfo`):
  1. item exists
  2. `item.type === 'found'`
  3. `item.status === 'active'`
  4. `item.postedBy` is not `req.user`
  5. no existing `pending` claim from this user on this item
  6. create claim with `claimedBy = req.user._id`
- [ ] `getMyClaims`: claims submitted by the user, populate item title/status.
- [ ] `getReceivedClaims`: claims on items posted by the user.
- [ ] `getClaimById`: allowed for claimant, item owner or admin only. If status is `approved` and the viewer is the claimant, include the finder's name and email; otherwise omit them.
- [ ] `reviewClaim` (`PATCH /claims/:id/review`, body `{ decision: 'approved' | 'rejected' }`):
  1. claim exists and is `pending`
  2. reviewer is the item owner or admin
  3. set status, `reviewedBy`, `reviewedAt`
  4. if approved: set item `status = 'resolved'` and mark all other pending claims on that item `rejected`
- [ ] `cancelClaim`: claimant only, only while `pending`.

### 5.2 Routes
- [ ] `routes/claimRoutes.js`; order static routes (`/mine`, `/received`) before `/:id`.

### 5.3 Test in Postman (two or three users: Owner, Claimant, Other)
- [ ] Claimant claims active found item -> 201 pending.
- [ ] Owner claims own item -> 400/403.
- [ ] Claim on a lost item / resolved item / removed item -> rejected.
- [ ] Second pending claim by same user -> rejected.
- [ ] Missing `message` or `identifyingDetails` -> 400.
- [ ] Other (unrelated) user reviews claim -> 403.
- [ ] Owner approves -> claim approved, item resolved, other pending claims rejected, new claims now blocked.
- [ ] Owner rejects -> claim rejected, item still active.
- [ ] Review an already-reviewed claim -> rejected.
- [ ] Claimant cancels pending claim -> cancelled; cancelling someone else's -> 403.
- [ ] Contact details only visible to the claimant after approval.
- [ ] Commit `feat: claim workflow`.

---

## Phase 6 – Admin API (about 30 min, optional but recommended)

- [ ] `adminController.getSummary`: counts of users, active items, pending claims (use `countDocuments`).
- [ ] `getUsers` (no passwords), `getItems` (all statuses, `?flagged=true` filter), `getClaims`.
- [ ] `updateItemStatus`: admin sets `active|resolved|removed` and can clear `isFlagged`.
- [ ] Mount under `/api/admin` with `protect` **and** `adminOnly` on the router.
- [ ] Test: normal user -> 403, no token -> 401, admin -> 200.
- [ ] Commit `feat: admin api`.

---

## Phase 7 – Frontend (about 4 hrs)

### 7.1 Foundation
- [ ] `services/api.js`: Axios instance with `baseURL = import.meta.env.VITE_API_URL`; request interceptor adds the token from `localStorage`; response interceptor on `401` clears the token and redirects to `/login`.
- [ ] `services/` files: `authService.js`, `itemService.js`, `claimService.js`, `adminService.js`.
- [ ] `context/AuthContext.jsx`: holds `user`, `token`, `login`, `register`, `logout`, loads the user via `/auth/me` on app start, exposes `loading`.
- [ ] `components/ProtectedRoute.jsx` and `AdminRoute.jsx` (wait for `loading`, then redirect).
- [ ] `App.jsx` with React Router routes for every page listed in Section 8 of the specification.
- [ ] Global CSS (or Tailwind) with a simple responsive layout and a colour palette.

### 7.2 Reusable components
- [ ] `Navbar` (links change with auth state and role), `Footer`.
- [ ] `FormInput`, `ImageUploader` (preview + client-side type/size check), `ItemCard`, `StatusBadge`, `SearchBar`, `FilterPanel`, `Pagination`.
- [ ] `LoadingSpinner`, `ErrorMessage`, `ConfirmationModal`.

### 7.3 Pages (build in this order, test each in the browser)
1. [ ] **Register** – fields with validation, show server errors, redirect after success.
2. [ ] **Login** – same; keep the user on the page with an error for wrong credentials.
3. [ ] **Browse items** – search box, filters (type/category/location), list of `ItemCard`s, loading state, empty state, pagination. Keep filters in the URL query string if time allows.
4. [ ] **Item details** – public details and image; show "Claim this item" only if `found` + `active` + logged in + not owner; show owner Edit/Delete buttons for the owner.
5. [ ] **Report item** – Lost/Found toggle, all fields, date picker (max today), image upload, success message, redirect to the item.
6. [ ] **Edit report** – prefilled form; protected; handles 403/404.
7. [ ] **Claim form** (modal or page) – message, identifying details, supporting info; show duplicate/own-item errors from the API.
8. [ ] **User dashboard** – tabs: My lost reports, My found reports, Claims I submitted (with cancel on pending), Claims received (link to review).
9. [ ] **Claim details/review** – claim info; Approve/Reject buttons for the owner with confirmation modal; after approval show finder contact to the claimant.
10. [ ] **Home** – intro, search bar that goes to Browse, latest listings, call-to-action buttons.
11. [ ] **Admin dashboard and lists** (if time) – summary cards, reports table with Remove/Resolve and a flagged filter, users table.
12. [ ] **Not found (404)** page.

### 7.4 Polish
- [ ] Every API call has loading, error and success handling.
- [ ] Buttons disabled while submitting (prevents double submit).
- [ ] Layout checked at mobile (375 px), tablet and desktop widths.
- [ ] No console errors or failed network requests.
- [ ] Commit after each page.

---

## Phase 8 – Integration and validation (about 1 hr)

- [ ] Field names used by the forms match the API exactly (`title`, `eventDate`, `identifyingDetails`, ...).
- [ ] Every important rule is validated on **both** frontend and backend.
- [ ] Expired token: edit `JWT_EXPIRES_IN` to `10s` temporarily, confirm the app logs out cleanly, then restore it.
- [ ] Confirm hiding a button is never the only protection: call protected endpoints directly in Postman as the wrong user.
- [ ] Confirm uploaded images display correctly from `/uploads`.
- [ ] Run the two full journeys in the browser:
  - **Lost journey:** register -> report lost item -> browse -> edit -> delete.
  - **Found/claim journey:** User A reports found item -> User B claims -> User A approves -> item shows resolved -> User B sees contact details.

---

## Phase 9 – Testing and bug log (about 1 hr)

- [ ] Create `docs/test-cases.md` with a table: **ID, Scenario, Steps, Expected, Actual, Status (Pass/Fail)**.
- [ ] Add at least the 17 tests from Section 11 of the specification plus the extra rows added there (expired token, cancel, flag, etc.).
- [ ] Record **actual** results only. Fix any failures, retest, and update the table.
- [ ] Keep a short "Bugs found and fixed" list with what failed, the cause and the fix. This is excellent material for interview questions and for one Code0 entry.
- [ ] Write the **Known limitations** list from what is genuinely true for your build (for example: uploads stored on local disk, no email notifications, no rate limiting, basic pagination only).
- [ ] Take screenshots (see Phase 10).

---

## Phase 10 – Documentation, GitHub and submission (about 1.5 hrs)

### 10.1 Code0 usage log
- [ ] Finalise `docs/code0-usage-log.md` using the template in Appendix A. Keep **3-5 real entries** covering different areas (e.g. a form component, an API route, the schema, authentication, a bug).
- [ ] For each entry, make sure the **independent verification** line says what *you* did (tests run, code read, behaviour observed), not just what the tool suggested.

### 10.2 Screenshots / demo
- [ ] Save to `docs/screenshots/`: Home, Browse with filters, Item details, Report form, Dashboard, Claim review, Admin dashboard, plus one Postman screenshot showing a `403` and one showing a validation error.
- [ ] Optional: a 2-3 minute screen recording of the main journey uploaded to Google Drive or YouTube (unlisted) with a viewable link.

### 10.3 README
- [ ] Write `README.md` from the skeleton in Appendix B and fill every section with your real details.
- [ ] Add `docs/architecture.md` with the architecture diagram and request flow.

### 10.4 Final repository checks
- [ ] Run `git status` and make sure no `.env`, `node_modules` or uploaded files are tracked. Search the repo for your MongoDB URI and JWT secret to be sure they are not committed.
- [ ] If a secret was ever committed, **rotate it** (change the Atlas password and the JWT secret) rather than only deleting the file.
- [ ] Push everything. Open the repository in an incognito window and confirm: README renders, images show, repository is public.
- [ ] Fresh-clone test: clone into a new folder, follow only the README, confirm it runs.

### 10.5 Send the email
- [ ] Reply to the assessment email using the template in Section 18 of the specification, including the repository link and the demo link.
- [ ] Reread the email for the correct link before sending.

---

## Phase 11 – Interview preparation (do this before any call)

Be able to answer, without looking at code:
- [ ] Why MERN, and how React talks to Express (Axios, JSON, CORS).
- [ ] The full path of a request: route -> middleware -> controller -> model -> response.
- [ ] How JWT works, where it is stored, what happens on expiry, and its trade-offs compared with httpOnly cookies.
- [ ] Why passwords are hashed and what salt rounds mean.
- [ ] How references and `populate()` link users, items and claims.
- [ ] How search and filters build the Mongo query and why input is escaped.
- [ ] How ownership is checked so one user cannot edit another's report.
- [ ] How a claim is approved, and what else changes at that moment.
- [ ] One bug you hit and how you fixed it.
- [ ] What you used Code0 for, what you changed, and what you verified yourself.
- [ ] What you would improve next (notifications, cloud image storage, rate limiting, automated tests).

---

# Appendices

## Appendix A – `docs/code0-usage-log.md` template

Fill this in as you really use Code0. Do not write entries for work you did not do with it.

```markdown
# Code0 Usage Log

Environment: VS Code <version>, Code0 extension <version>, <OS>

## Activity 1 – <short title, e.g. Item report form>
- **Date:**
- **Feature / bug:**
- **What I asked Code0 (summary):**
- **How Code0 helped:**
- **What I changed or rejected:**
- **What I independently verified:** (tests run, behaviour observed, code reviewed)
- **Final outcome:**

## Activity 2 – <title>
(same fields)

## Activity 3 – <title>
(same fields)

## Overall reflection
- What worked well:
- Where it was wrong, unclear or needed correction:
- How I decided whether to trust a suggestion:
```

## Appendix B – README skeleton

```markdown
# FindIt – Lost & Found Portal

One-paragraph description.

## Problem and solution
## Features
## Technologies used
## Architecture
(diagram + request flow)
## Folder structure
## Database design
(collections and relationships)
## API overview
(table of endpoints)
## Installation and setup
### Prerequisites
### Backend
### Frontend
### Environment variables
(names only, no real values)
## Screenshots / demo
## Testing
(summary + link to docs/test-cases.md)
## Known limitations
## Code0 usage experience
(3-5 activities: what I asked, how it helped, what I verified, outcome)
## Future improvements
```

## Appendix C – Quick API test order (Postman)

1. Register User A, User B, User C -> save their tokens.
2. Make one user an admin in the database.
3. A creates a found item (with image) and a lost item.
4. B and C list and search items.
5. B claims A's found item; C claims it too.
6. B tries a second claim on the same item (expect rejection).
7. A approves B's claim; confirm C's claim is rejected and the item is resolved.
8. B reads the claim details and sees A's contact information; C does not.
9. C tries to review or edit A's data (expect 403).
10. Admin calls `/admin/summary`; a normal user calls it (expect 403).

## Appendix D – Common problems

| Symptom | Likely cause |
|---|---|
| CORS error in the browser | `CLIENT_URL` does not match the frontend origin, or `cors()` is added after the routes |
| `/items/mine` returns a cast error | The route is declared after `/items/:id` |
| Cannot connect to Atlas | IP not whitelisted or wrong password (special characters must be URL-encoded) |
| Password is `undefined` at login | Forgot `.select('+password')` on the query |
| Images not showing | `/uploads` not served statically or wrong `imageUrl` path |
| Form values arrive empty on the server | Missing `multer` on a multipart route, or `Content-Type` was overridden manually |
| Logged out on page refresh | Token not reloaded from `localStorage` in `AuthContext` |
