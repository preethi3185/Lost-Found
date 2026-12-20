# Code0 Usage Log

## Entry 1: Item and Claim schema review

- **Date:** 20 Dec 2026
- **Feature:** Reviewing the Mongoose Item and Claim schemas
- **Prompt:** "Review backend/models/Item.js and backend/models/Claim.js for missing validation, indexes or bugs. Don't change any files, just list suggestions."
- **How Code0 helped:** Reviewed the original models and identified missing future-date validation, a minimum claim-message length, and a category compound index. It also suggested checking item existence and preventing self-claims in the future claim controller.
- **What I accepted / rejected:** Added future-date validation to Item, a 10-character minimum to Claim messages, and a compound Item index on type, category, status, and creation time. Item-existence and self-claim checks remain controller responsibilities. Rejected TTL deletion and unique title/status indexes because they conflict with the app's retention and reporting rules.
- **What I verified independently:** Read the original model files. They used `dateOccurred`, `owner`, and `claimant`, and did not reject future dates or short claim messages; their Item index did not include category. Replaced Item and Claim to use the planned `eventDate`, `postedBy`, and `claimedBy` names. After the changes, a future `eventDate` produced `Event date cannot be in the future.`, a two-character message failed the 10-character minimum, and schema index output showed `{ type: 1, category: 1, status: 1, createdAt: -1 }` and the unique `{ item: 1, claimedBy: 1 }` index. `User.js` already has the required fields, password selection rule, role enum/default, and timestamps.
- **Outcome:** Updated `Item.js` and `Claim.js`; confirmed `User.js` already meets the authentication schema checklist. No controller or database integration test has been run yet.

