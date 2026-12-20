# FindIt verification log

Only checks actually run are marked **Pass**. Backend route tests use mocked model persistence; a pass confirms route, validation, authorization, and response behavior, not a live MongoDB deployment.

## Backend tests

Command: `Set-Location .\backend; npm test`

Latest result: **18 passed, 0 failed**. The five existing authentication tests remain passing.

| ID | Scenario | Verified behavior | Status |
|---|---|---|---|
| AUTH-01 | Registration, duplicate account, and login | Invalid registration and duplicate email return 400; valid registration returns a token without password; invalid login returns 401 | Pass |
| AUTH-02 | Password hashing | User save hook hashes with bcrypt cost 10; password comparison succeeds | Pass |
| AUTH-03 | Current-user authentication | Missing and invalid bearer tokens return 401; valid token returns current user | Pass |
| AUTH-04 | Admin middleware | Normal user receives 403; admin passes | Pass |
| ITEM-01 | Item creation and validation | Lost/found creation uses authenticated owner and forced safe status; invalid title/date rejected | Pass |
| ITEM-02 | Item listing and dashboard reports | Newest-first pagination, active-only public list, and owner-scoped `/mine` verified | Pass |
| ITEM-03 | Categories, search, and filters | Category list; combined type/category/location/text filters; title and description search; regex metacharacters treated literally; no matches return an empty list | Pass |
| ITEM-04 | Item read/update/remove authorization | Invalid IDs and missing/removed reports handled; only owner/admin may update or remove; protected fields rejected | Pass |
| ITEM-05 | Image upload | Optional upload, valid PNG/JPEG/WebP, spoofed/unsupported files, 2 MB limit, generated URL, static MIME and `nosniff`, and multipart edit verified | Pass |
| CLAIM-01 | Claim creation and duplicate handling | Authentication, validation, own-item/lost-item restrictions, pending-claim duplicate check, and resubmission after cancellation verified | Pass |
| CLAIM-02 | Claim access and dashboard lists | Submitted and received claims scoped to current claimant/report owner; unrelated user denied; private claimant data is not exposed | Pass |
| CLAIM-03 | Claim review and privacy | Owner approval resolves item and rejects other pending claims; rejection leaves item active; finder contact appears only to approved claimant | Pass |
| ADMIN-01 | Admin APIs and moderation | Unauthenticated/normal-user denial; admin summary, users, items, claims, flagged filter, report flagging, status moderation, and soft removal/restoration verified | Pass |

## Frontend checks

| ID | Scenario | Verified behavior | Status |
|---|---|---|---|
| UI-01 | Registration mismatch message | Earlier browser check showed the mismatch message and prevented the API request | Pass |
| UI-02 | Responsive registration layout | Earlier browser check at 375 px had no horizontal overflow | Pass |
| UI-03 | Frontend lint | `npm run lint` completed successfully after API integration | Pass |
| UI-04 | Production build | `npm run build` completed successfully after API integration | Pass |

The admin page now fetches and displays claims and links to the existing claim review page. A full browser journey against the newly implemented APIs has not been run.

## Pending environment checks

- Start the backend against the configured MongoDB/Atlas database and verify the connection and transaction support.
- If the database contains the old unconditional `(item, claimedBy)` unique index, inspect and migrate it to the partial pending-only index before relying on resubmission.
- Exercise registration, report, image, claim, dashboard, and admin workflows using Postman or a browser against that database.
- Confirm deployment CORS, filesystem persistence for `backend/uploads/items`, and a trusted way to provision an admin account.
- No Code0 usage records were added; document actual Code0 activity separately.
