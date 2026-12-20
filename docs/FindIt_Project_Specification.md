# FindIt – Lost & Found Portal
## MERN Stack Technical Assessment: Project Specification and Development Task Plan

**Project type:** Full-stack web application
**Difficulty:** Medium
**Stack:** MongoDB, Express.js, React.js, Node.js
**Purpose:** Help people report, search for, and recover lost belongings through a centralized platform.

---

## 0. Assessment requirements and how this project meets them

**Deadline:** the hiring process concludes before **22 December 2026**. Submit as early as possible.

| Requirement from the assessment email | How FindIt satisfies it |
|---|---|
| Identify a practical problem and define core features | Section 1 (problem statement) and Section 3 (modules A-H) |
| Functional frontend and backend with database integration | React (Vite) + Express + MongoDB (Sections 4-8) |
| Clean, structured, maintainable architecture | Layered backend (routes, middleware, controllers, models) and structured frontend (Section 9) |
| Validations and error handling | Backend validation middleware, central error middleware, frontend form validation (Sections 3, 7, 13) |
| Test major workflows and fix bugs | Testing plan in Section 11 and test log in `docs/test-cases.md` |
| **Mandatory:** use the Code0 VS Code extension and document 3-5 activities (how it helped, what you independently verified, final outcome) | Section 12 and `docs/code0-usage-log.md` |
| Public GitHub repository with source code and README | Section 15 (README contents) and Section 18 (submission checklist) |
| README: description/features, technologies/architecture, install/run steps, screenshots or demo, testing and known limitations, Code0 experience | Section 15 maps each item |
| Reply to the email with the public repository link and demo links | Section 18 (email template) |
| Be able to explain every component independently | Section 16 (interview preparation) |

---

## 1. Project overview

FindIt is a web-based Lost and Found Management System. Users can create accounts, report belongings they have lost or found, browse listings, search and filter reports, and submit claims for found items they believe belong to them. An administrator can review users and listings and manage inappropriate or duplicate reports.

### Problem statement

People often report missing belongings through social media, notice boards, or word of mouth. These methods make it difficult to search across reports, keep information organized, and track whether an item has been recovered.

### Proposed solution

FindIt provides one searchable platform for lost and found reports. Each report includes item details, category, location, date, description, image (optional), and status. Users can submit a claim against a found-item listing. The person who posted the found item can review the claim and approve or reject it.

### Objectives

1. Provide secure registration and login.
2. Allow authenticated users to create and manage lost and found reports.
3. Make reports searchable and filterable.
4. Support claim submission and claim-status tracking.
5. Provide an administrator area for basic moderation.
6. Validate input and handle errors consistently.
7. Test the main user journeys and document known limitations.

### Scope and practical boundaries

- The first version is a web application, not a mobile app.
- Users can only edit or delete their own reports.
- A claim can only be submitted for an active found-item report.
- The poster of a found item decides whether to approve or reject a claim.
- Do not display private contact details publicly. Use an in-app claim flow and show only the information needed for the workflow.
- Image upload is optional. Set a reasonable file-size limit and allow only image file types.
- Admin features are limited to basic moderation and user/report management.
- Do not implement online payments, live chat, maps, email/SMS notifications, or AI matching in the assessment version unless the core workflow is already complete.

---

## 2. User roles

### Guest
- View active lost and found listings.
- Search and filter listings.
- Open an item detail page.
- Register or log in to create a report or submit a claim.

### Registered user
- Create, edit, and delete their own reports.
- View their own reports.
- Submit a claim for a found item.
- View the claims they submitted and their statuses.
- Review claims submitted against their found-item reports.
- Approve or reject a claim for an item they posted.

### Administrator
- View users and item reports.
- Change a report to removed or resolved where appropriate.
- Review reports flagged for moderation.
- View claim records for administrative support.
- Access the admin dashboard through an admin-only role check.

---

## 3. Functional requirements and modules

### Module A – Authentication and account management
- Registration with name, email, and password.
- Login with email and password.
- Hash passwords using bcrypt before saving.
- Issue a JWT after successful login.
- Protect private API routes using authentication middleware.
- Support logout by clearing the client-side token.
- Restrict admin APIs to users with the admin role.

**Validation:** name is required; email must be valid and unique; password must meet the chosen minimum length; missing or invalid credentials return clear errors.

### Module B – Lost item reports
Users can create a lost-item report with:
- Item name
- Category
- Description
- Location where it was lost
- Date lost
- Optional image

Users can view, edit, and delete their own lost reports. Reports can have statuses such as `active`, `resolved`, or `removed`.

### Module C – Found item reports
Users can create a found-item report with:
- Item name
- Category
- Description
- Location where it was found
- Date found
- Optional image

Users can browse found reports. The report owner can update or remove their own listing.

### Module D – Browse, search, and filters
- Show active reports in a listing page.
- Search by item name or description.
- Filter by report type (`lost` or `found`).
- Filter by category and location.
- Sort by newest first.
- Show an empty state when no reports match.
- Use pagination or a simple page limit if the number of reports grows.

### Module E – Item details
- Show all public details for a report.
- Show the report type and current status.
- Show the date and location.
- Show the image if one exists.
- Show a claim action only for an active found-item report and an authenticated user who is not the poster.
- Do not expose private account information.

### Module F – Claim management
A user can submit a claim for an active found-item report with:
- A short explanation of why they believe the item is theirs.
- Identifying details that are not already publicly visible.
- Optional supporting information.

Claim statuses:
- `pending`
- `approved`
- `rejected`
- `cancelled`

Rules:
- A user cannot claim their own found-item report.
- A user cannot submit duplicate pending claims for the same item.
- Only the owner of the found-item report or an admin can review a claim.
- The reviewer can approve or reject a pending claim.
- The claimant can view the current claim status.
- On approval, mark the found-item report as `resolved` and prevent new claims against it.
- On approval, automatically mark all other `pending` claims on the same item as `rejected`.
- Only after approval may the claimant see the finder's name and email on the claim details page (the only place private contact information is revealed).
- Cancelling is allowed only by the claimant and only while the claim is `pending`.

### Module G – User dashboard
Provide sections for:
- My lost reports
- My found reports
- Claims I submitted
- Claims received on my found reports
- Status labels and relevant actions

### Module H – Admin dashboard
- Summary counts for users, active reports, and pending claims.
- List and inspect reports.
- Remove inappropriate or duplicate reports.
- View user accounts and basic account information.
- Restrict admin endpoints on the backend, not just hide admin links in React.

---

## 4. Recommended technology choices

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js with Vite | Build the user interface |
| Styling | CSS or Tailwind CSS | Responsive styling |
| Routing | React Router | Client-side page navigation |
| API client | Axios | Send requests to backend |
| Backend | Node.js | JavaScript runtime |
| API framework | Express.js | REST API routes and middleware |
| Database | MongoDB | Store users, reports, and claims |
| ODM | Mongoose | Schemas and database operations |
| Authentication | JSON Web Token (JWT) | Authenticate API requests |
| Password security | bcrypt | Hash passwords |
| Uploads | Multer | Receive optional item images |
| Testing | Postman or Thunder Client | Test API workflows |
| Version control | Git and GitHub | Source control and public repository |
| Required AI tool | Code0 VS Code extension | Assist with selected development tasks |

Use environment variables for database credentials, JWT secret, and server configuration. Do not commit `.env` files or secrets.

---

## 5. High-level system architecture

```text
                   USER / ADMIN
                        |
                        v
              React.js Frontend (Vite)
       Pages | Components | Forms | Dashboard
                        |
                 Axios HTTP requests
                 JSON / multipart data
                        |
                        v
             Node.js + Express.js API
       -------------------------------------
       Routes -> Authentication Middleware
              -> Validation Middleware
              -> Controllers
              -> Mongoose Models
       -------------------------------------
                        |
                        v
                    MongoDB
             Users | Items | Claims
```

### Request flow example: create a found-item report

1. The user fills in the found-item form in React.
2. React validates required fields and sends the request using Axios.
3. Express receives the request at `POST /api/items`.
4. Authentication middleware verifies the JWT.
5. Validation checks the request body and optional image.
6. The controller creates an item document through Mongoose.
7. MongoDB saves the report.
8. Express returns a success response with the created report.
9. React displays a success message and refreshes the report list.

### Backend organization

- **Routes:** define URL paths and connect middleware/controllers.
- **Controllers:** contain request-handling and business logic.
- **Models:** define MongoDB document schemas.
- **Middleware:** authenticate users, authorize roles, validate requests, and handle errors.
- **Config:** connect to MongoDB and load configuration.
- **Uploads:** store local development uploads if local storage is used. For deployment, use a persistent upload service or document that local uploads may not persist.

---

## 6. Database design

Use three main MongoDB collections: `users`, `items`, and `claims`.

### User model

| Field | Type | Rules / purpose |
|---|---|---|
| `_id` | ObjectId | MongoDB identifier |
| `name` | String | Required |
| `email` | String | Required, unique, lowercase |
| `password` | String | Required hashed password; never return in API responses |
| `role` | String | `user` or `admin`; default `user` |
| `createdAt` | Date | Creation timestamp |
| `updatedAt` | Date | Update timestamp |

### Item model

| Field | Type | Rules / purpose |
|---|---|---|
| `_id` | ObjectId | MongoDB identifier |
| `title` | String | Required |
| `description` | String | Required |
| `type` | String | `lost` or `found` |
| `category` | String | Required; controlled list |
| `location` | String | Required |
| `eventDate` | Date | Date lost or found |
| `imageUrl` | String | Optional image path or URL |
| `status` | String | `active`, `resolved`, or `removed` |
| `postedBy` | ObjectId | Reference to User |
| `isFlagged` | Boolean | Default `false`; set when a user reports a listing for moderation |
| `createdAt` | Date | Creation timestamp |
| `updatedAt` | Date | Update timestamp |

### Claim model

| Field | Type | Rules / purpose |
|---|---|---|
| `_id` | ObjectId | MongoDB identifier |
| `item` | ObjectId | Reference to Item |
| `claimedBy` | ObjectId | Reference to User |
| `message` | String | Required claim explanation |
| `identifyingDetails` | String | Required; details not shown publicly (e.g. contents, marks, serial number) |
| `supportingInfo` | String | Optional extra information |
| `status` | String | `pending`, `approved`, `rejected`, `cancelled` |
| `reviewedBy` | ObjectId | Optional User reference |
| `reviewedAt` | Date | Optional review timestamp |
| `createdAt` | Date | Creation timestamp |
| `updatedAt` | Date | Update timestamp |

### Relationships

```text
User 1 -------- many Items
User 1 -------- many Claims (as claimant)
Item 1 -------- many Claims
User 1 -------- many Claims (as reviewer, optional)
```

Use Mongoose `ObjectId` references and `populate()` where appropriate. Add indexes for common searches such as item `type`, `category`, `status`, `createdAt`, and user email. Consider a text index on title and description if using MongoDB text search.

---

## 7. REST API design

Base URL during local development: `http://localhost:5000/api`

### Authentication APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Log in and return token |
| GET | `/auth/me` | Authenticated | Get current user profile |

### Item APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/items` | Public | List active items with search and filters |
| GET | `/items/:id` | Public | Get item details |
| POST | `/items` | Authenticated | Create lost or found report |
| PATCH | `/items/:id` | Owner/Admin | Update a report |
| DELETE | `/items/:id` | Owner/Admin | Delete or soft-remove a report |
| GET | `/items/mine` | Authenticated | Get current user's reports |
| POST | `/items/:id/flag` | Authenticated | Flag a listing for moderation (one flag per user is enough for this version) |

> **Route order matters:** register `/items/mine` **before** `/items/:id`, otherwise Express treats `mine` as an id.

Suggested query parameters for `GET /items`:
- `type=lost` or `type=found`
- `category=Electronics`
- `location=Central`
- `search=wallet`
- `page=1`
- `limit=10`

### Claim APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/claims` | Authenticated | Submit a claim |
| GET | `/claims/mine` | Authenticated | View claims submitted by current user |
| GET | `/claims/received` | Authenticated | View claims on user's found reports |
| PATCH | `/claims/:id/review` | Item owner/Admin | Approve or reject a pending claim |
| PATCH | `/claims/:id/cancel` | Claim owner | Cancel own pending claim |
| GET | `/claims/:id` | Claimant, item owner or Admin | Claim details (used by the claim details/review page) |

### Admin APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/summary` | Admin | Dashboard counts |
| GET | `/admin/users` | Admin | List users |
| GET | `/admin/items` | Admin | List and inspect reports |
| PATCH | `/admin/items/:id/status` | Admin | Change report status |
| GET | `/admin/claims` | Admin | View all claim records |

`GET /admin/items` supports `?flagged=true` to list reports flagged for moderation.

### Consistent response examples

Success:

```json
{
  "success": true,
  "message": "Item created successfully",
  "data": {
    "id": "example-item-id",
    "title": "Black wallet"
  }
}
```

Error:

```json
{
  "success": false,
  "message": "Title is required"
}
```

Use suitable HTTP status codes, for example `200`, `201`, `400`, `401`, `403`, `404`, and `500`.

---

## 8. Frontend pages and components

### Public pages
1. **Home page:** introduction, search bar, latest listings, links to report an item.
2. **Browse items page:** item cards, search, filters, sorting, and empty state.
3. **Item details page:** item information and claim action for eligible found reports.
4. **Register page:** account creation form.
5. **Login page:** sign-in form.

### Authenticated pages
6. **Report item page:** select Lost or Found and enter report details.
7. **Edit report page:** update a report owned by the logged-in user.
8. **User dashboard:** own reports and claim activity.
9. **Claim details/review page:** inspect a claim and approve or reject if authorized.
10. **Profile page:** show and update basic account details if implemented.

### Admin pages
11. **Admin dashboard:** summary and management links.
12. **Admin reports/users page:** review listings and users.

### Reusable components
- Navbar
- Footer
- ItemCard
- SearchBar
- FilterPanel
- FormInput
- ImageUploader
- StatusBadge
- ProtectedRoute
- AdminRoute
- LoadingSpinner
- ErrorMessage
- ConfirmationModal
- Pagination

---

## 9. Suggested folder structure

```text
FindIt/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── itemController.js
│   │   ├── claimController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── adminMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Item.js
│   │   └── Claim.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── itemRoutes.js
│   │   ├── claimRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/
│   ├── uploads/
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── architecture.md
│   ├── test-cases.md
│   └── code0-usage-log.md
├── README.md
└── .gitignore
```

---

## 10. Development task breakdown

Complete tasks in this order. Mark each task only after it has been implemented and tested.

### Phase 1 – Project setup
- [ ] Create the `FindIt` project folder.
- [ ] Create separate `frontend` and `backend` folders.
- [ ] Initialize React with Vite.
- [ ] Initialize the Node.js backend.
- [ ] Install required dependencies.
- [ ] Add development scripts.
- [ ] Create `.env.example` files.
- [ ] Configure `.gitignore`.
- [ ] Confirm frontend and backend start successfully.

### Phase 2 – Backend and database
- [ ] Configure Express server.
- [ ] Configure MongoDB connection using Mongoose.
- [ ] Create User model.
- [ ] Create Item model.
- [ ] Create Claim model.
- [ ] Add centralized error-handling middleware.
- [ ] Add request validation.
- [ ] Test database connection and basic API health route.

### Phase 3 – Authentication
- [ ] Implement registration API.
- [ ] Hash passwords with bcrypt.
- [ ] Implement login API.
- [ ] Generate and verify JWT.
- [ ] Add authentication middleware.
- [ ] Add admin-role middleware.
- [ ] Test valid and invalid login scenarios.
- [ ] Ensure password hashes are never sent to the frontend.

### Phase 4 – Item management
- [ ] Implement create-item API for lost and found reports.
- [ ] Validate required item fields.
- [ ] Implement optional image upload with Multer.
- [ ] Implement list-items API.
- [ ] Implement item-details API.
- [ ] Implement search and filters.
- [ ] Implement edit-item API with owner authorization.
- [ ] Implement delete or soft-remove API with owner authorization.
- [ ] Test all item CRUD operations.

### Phase 5 – Claim management
- [ ] Implement claim submission API.
- [ ] Prevent claims on lost, removed, or resolved reports.
- [ ] Prevent users from claiming their own reports.
- [ ] Prevent duplicate pending claims.
- [ ] Implement claims submitted by me API.
- [ ] Implement claims received API.
- [ ] Implement approve/reject functionality.
- [ ] Update item status after an approved claim.
- [ ] Test unauthorized and invalid claim attempts.

### Phase 6 – Frontend development
- [ ] Set up React Router.
- [ ] Create common layout, navbar, and footer.
- [ ] Build home page.
- [ ] Build registration and login forms.
- [ ] Connect authentication APIs.
- [ ] Add protected routes.
- [ ] Build browse-items page.
- [ ] Build item cards and details page.
- [ ] Build lost/found report form.
- [ ] Build edit-report page.
- [ ] Add search and filters.
- [ ] Build user dashboard.
- [ ] Build claim submission and review screens.
- [ ] Build admin dashboard and management screens.
- [ ] Add loading, error, success, and empty states.
- [ ] Make the interface responsive.

### Phase 7 – Integration and validation
- [ ] Connect every frontend form to the correct API.
- [ ] Check frontend and backend field names match.
- [ ] Validate forms on the frontend.
- [ ] Repeat important validation on the backend.
- [ ] Handle expired or invalid JWT tokens.
- [ ] Check ownership and role permissions.
- [ ] Check image file type and size.
- [ ] Fix console errors and failed network requests.
- [ ] Test the complete lost-item workflow.
- [ ] Test the complete found-item and claim workflow.

### Phase 8 – Testing
- [ ] Test user registration.
- [ ] Test login and logout.
- [ ] Test invalid credentials.
- [ ] Test lost-item creation.
- [ ] Test found-item creation.
- [ ] Test search and filters.
- [ ] Test edit and delete permissions.
- [ ] Test claim submission.
- [ ] Test duplicate claim prevention.
- [ ] Test claim approval and rejection.
- [ ] Test admin-only routes.
- [ ] Test responsive layout.
- [ ] Record known limitations.

### Phase 9 – Code0 evidence and documentation
- [ ] Use the required Code0 VS Code extension during development.
- [ ] Record at least 3 and at most 5 genuine Code0-assisted activities.
- [ ] For each activity, record the task, how Code0 helped, what you independently checked, and the outcome.
- [ ] Add project description and features to README.
- [ ] Add architecture and technology details.
- [ ] Add setup and execution instructions.
- [ ] Add screenshots or a short demo.
- [ ] Add testing details and known limitations.
- [ ] Add Code0 usage experience.
- [ ] Confirm the repository contains no secrets.

### Phase 10 – GitHub submission
- [ ] Create a public GitHub repository.
- [ ] Push the complete source code.
- [ ] Verify README renders correctly.
- [ ] Verify setup instructions on a clean environment if possible.
- [ ] Add screenshots or demo link.
- [ ] Copy the public repository URL.
- [ ] Reply to the assessment email with the repository and demo links.

---

## 11. Testing plan and acceptance criteria

| Test | Expected result |
|---|---|
| Register with valid details | Account is created |
| Register with an existing email | Clear validation error |
| Login with incorrect password | Unauthorized error |
| Open protected page without login | Redirect to login or show unauthorized state |
| Create a valid lost report | Report is saved and displayed |
| Create a valid found report | Report is saved and displayed |
| Submit a report without required title | Validation error |
| Search for an item | Matching results are displayed |
| Edit another user's report | Request is forbidden |
| Delete another user's report | Request is forbidden |
| Claim an active found item | Pending claim is created |
| Claim own found report | Request is rejected |
| Submit duplicate pending claim | Request is rejected |
| Approve a pending claim as item owner | Claim approved and item resolved |
| Review claim as unrelated user | Request is forbidden |
| Access admin endpoint as normal user | Request is forbidden |
| Upload a non-image or oversized file | Upload is rejected |
| Use an expired or tampered JWT | `401` returned; frontend redirects to login |
| Claim a lost-type, resolved or removed item | Request is rejected |
| Approve one claim when others are pending | Other pending claims on the item become `rejected` |
| Cancel own pending claim | Status becomes `cancelled` |
| Cancel someone else's claim | Request is forbidden |
| Flag a listing, then open admin flagged list | Listing appears for moderation |
| API responses for items/claims | Never include `password` or the poster's email |

### Definition of done

The assessment version is ready when:
- Registration and login work.
- Lost and found reports can be created and browsed.
- Search and filters work.
- Users can edit/delete only their own reports.
- Claim submission and review work with authorization checks.
- Admin-only routes are protected.
- Main workflows have been tested.
- README, screenshots/demo, and Code0 usage notes are included.
- The public GitHub repository can be accessed.

---

## 12. Code0 usage documentation

The assessment requires 3–5 real development activities using Code0. Keep a record as you work. The following are suggested activities, not claims that the work has already happened.

| Activity | How Code0 may help | What you must independently verify |
|---|---|---|
| 1. React report form | Suggest form component structure and field handling | Required fields, form submission, validation messages, and responsive display |
| 2. Express item API | Help draft route/controller logic | HTTP methods, status codes, validation, database persistence, and error responses |
| 3. MongoDB schema | Suggest Mongoose schema structure | Required fields, enums, references, indexes, and actual saved documents |
| 4. Authentication | Help draft JWT middleware or auth flow | Token verification, password hashing, expired-token behavior, and route protection |
| 5. Bug fixing/testing | Help interpret an error or suggest a fix | Reproduce the bug, apply the fix, and rerun the relevant workflow |

For each activity, record:
- Date
- Feature or bug worked on
- Prompt or assistance requested from Code0 (brief summary)
- Code0 suggestion used or modified
- What you checked independently
- Test performed
- Final outcome

Do not claim Code0 generated or fixed something unless you actually used it for that task. Understand all code before submission.

**Where this goes:** keep the running notes in `docs/code0-usage-log.md` while you build, then copy the final 3-5 entries into the README section "Code0 usage experience". Each entry must state: how Code0 helped, what you independently verified, and the final outcome.

---

## 13. Security and quality checklist

- Hash passwords; never store plain-text passwords.
- Keep MongoDB URI and JWT secret in environment variables.
- Do not commit `.env` files.
- Validate all important data on the backend.
- Check ownership before allowing item edits or deletion.
- Check roles on every admin API.
- Do not trust a user ID or role sent by the frontend; derive identity from the verified token.
- Limit upload size and allow only supported image MIME types/extensions.
- Avoid exposing private user information in public item responses.
- Use consistent API error responses.
- Add basic rate limiting to authentication routes if time permits.
- Use safe defaults for CORS and production configuration.

---

## 14. Run instructions template

The exact commands may vary depending on the final package setup. Update this section to match the actual scripts and environment variables in your repository.

### Prerequisites
- Node.js and npm
- MongoDB local installation or MongoDB Atlas account
- Git
- VS Code with the required Code0 extension

### Backend
```bash
cd backend
npm install
```

Create `backend/.env` based on `.env.example` and set:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

Start the backend using the script configured in `package.json`, for example:
```bash
npm run dev
```

### Frontend
Open a second terminal:
```bash
cd frontend
npm install
```

Create `frontend/.env` based on `.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:
```bash
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

Never put real credentials or secrets in README or GitHub.

---

## 15. Suggested README contents

The final GitHub README should include:
1. Project title and short description.
2. Problem statement and solution.
3. Main features.
4. Technologies used.
5. Architecture diagram.
6. Folder structure.
7. Database collections and relationships.
8. API overview.
9. Installation and execution steps.
10. Environment variable names (not actual secret values).
11. Screenshots or demo video.
12. Testing performed and results.
13. Known limitations.
14. Code0 usage experience with 3–5 actual activities.
15. Future improvements.

### Possible future improvements
- Email notifications for claim updates.
- Map-based location display.
- More advanced matching of lost and found descriptions.
- In-app messaging with privacy controls.
- Deployment and persistent cloud image storage.

---

## 16. Interview explanation

**Short explanation:**

“FindIt is a MERN stack-based Lost and Found Portal. I developed it to provide a centralized platform where users can report lost or found belongings. Users can register and log in, create item reports, search and filter listings, and submit claims for found items. The backend is built using Node.js and Express.js, and MongoDB stores user, item, and claim information. I used JWT for authentication and role-based authorization to protect private operations. I also implemented validation and error handling and tested the main workflows.”

**Be ready to explain:**
- Why you selected MERN.
- How React communicates with Express.
- How JWT authentication works.
- Why passwords are hashed.
- How MongoDB references connect users, items, and claims.
- How search and filtering work.
- How you prevent one user from editing another user's report.
- How a claim is approved or rejected.
- What you used Code0 for and what you verified yourself.

---

## 17. Recommended implementation priority

Because this is a time-limited assessment, build in this order:

**Must complete first**
1. Authentication
2. Create and view lost/found reports
3. Item details
4. Search and filters
5. Edit/delete own reports
6. Basic claim submission and review
7. Validation and authorization
8. README and Code0 evidence

**Add if time permits**
1. Admin dashboard
2. Pagination
3. More detailed profile editing
4. Additional dashboard statistics
5. Email notifications or advanced matching

A smaller, fully working and well-tested application is stronger than a large application with incomplete workflows.

---

## 18. Submission checklist and reply email

### Final checklist
- [ ] Public GitHub repository opens without logging in (test in a private/incognito window).
- [ ] Source code for `frontend` and `backend` is pushed; `node_modules`, `.env` and `uploads` content are not.
- [ ] `.env.example` files exist for both apps; no secrets anywhere in the commit history.
- [ ] README covers all 15 items in Section 15, with working screenshots or a demo link.
- [ ] README contains 3-5 genuine Code0 activities (helped with, verified independently, outcome).
- [ ] Setup steps were followed once from a fresh clone and work.
- [ ] Testing results and known limitations are listed.
- [ ] You can explain every file and every request flow without looking at the code.

### Reply email template
```text
Subject: Technical Assessment Submission - Preethi Alavala

Dear Hiring Team,

Please find my MERN stack technical assessment submission below.

Project: FindIt - Lost & Found Portal
GitHub repository (public): <repository link>
Demo (screenshots / video): <demo link>

The README covers the project description, architecture, setup steps, testing,
known limitations and my experience using the Code0 VS Code extension.

Thank you for the opportunity.

Regards,
Preethi Alavala
```
