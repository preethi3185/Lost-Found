process.env.JWT_SECRET = 'claim-route-tests-use-a-local-secret';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const User = require('../models/User');
const claimRoutes = require('../routes/claimRoutes');
const errorMiddleware = require('../middleware/errorMiddleware');

const ownerId = '111111111111111111111111';
const claimantId = '222222222222222222222222';
const otherClaimantId = '333333333333333333333333';
const otherUserId = '444444444444444444444444';
const adminId = '555555555555555555555555';
const itemId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const lostItemId = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const users = new Map([
  [ownerId, { _id: ownerId, id: ownerId, name: 'Finder', email: 'finder@example.test', role: 'user' }],
  [claimantId, { _id: claimantId, id: claimantId, name: 'Claimant', email: 'claimant@example.test', role: 'user' }],
  [otherClaimantId, { _id: otherClaimantId, id: otherClaimantId, name: 'Second claimant', email: 'second@example.test', role: 'user' }],
  [otherUserId, { _id: otherUserId, id: otherUserId, name: 'Other user', email: 'other@example.test', role: 'user' }],
  [adminId, { _id: adminId, id: adminId, name: 'Admin', email: 'admin@example.test', role: 'admin' }],
]);
const items = new Map();
const claims = new Map();
let nextClaimId = 1;
const originalStartSession = mongoose.startSession;

const refId = (value) => String(value?._id || value);
const cloneItem = (item) => ({
  ...item,
  async save() {
    items.set(String(this._id), this);
    return this;
  },
});
const cloneClaim = (claim) => ({
  ...claim,
  async save() {
    claims.set(String(this._id), this);
    return this;
  },
});

const matchesClaim = (claim, filter) => {
  if (filter.claimedBy && refId(claim.claimedBy) !== refId(filter.claimedBy)) return false;
  if (filter.item && filter.item.$in) {
    return filter.item.$in.some((id) => refId(id) === refId(claim.item));
  }
  return true;
};

class FakeQuery {
  constructor(getResult) {
    this.getResult = getResult;
    this.populatePaths = [];
    this.sortOrder = null;
  }

  populate(pathOrOptions, select) {
    this.populatePaths.push(
      typeof pathOrOptions === 'string' ? { path: pathOrOptions, select } : pathOrOptions
    );
    return this;
  }

  sort(order) {
    this.sortOrder = order;
    return this;
  }

  select() {
    return this;
  }

  session() {
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve()
      .then(async () => {
        let result = this.getResult();
        if (Array.isArray(result)) {
          result = result.map((record) =>
            record.item !== undefined ? cloneClaim(record) : cloneItem(record)
          );
          if (this.sortOrder?.createdAt === -1) {
            result.sort((left, right) => right.createdAt - left.createdAt);
          }
        } else if (result) {
          result = result.item !== undefined ? cloneClaim(result) : cloneItem(result);
        }

        const populateRecord = (record) => {
          for (const options of this.populatePaths) {
            if (options.path === 'item') {
              const item = items.get(refId(record.item));
              if (!item) {
                record.item = null;
                continue;
              }
              const populatedItem = cloneItem(item);
              const poster = users.get(refId(item.postedBy));
              populatedItem.postedBy = poster ? { _id: poster._id, name: poster.name } : null;
              record.item = populatedItem;
            } else if (options.path === 'claimedBy') {
              const claimant = users.get(refId(record.claimedBy));
              record.claimedBy = claimant
                ? { _id: claimant._id, name: claimant.name }
                : null;
            }
          }
        };
        if (Array.isArray(result)) result.forEach(populateRecord);
        else if (result) populateRecord(result);
        return result;
      })
      .then(resolve, reject);
  }
}

Item.findById = (id) => new FakeQuery(() => items.get(String(id)) || null);
Item.find = (filter) =>
  new FakeQuery(() =>
    [...items.values()].filter(
      (item) => !filter.postedBy || refId(item.postedBy) === refId(filter.postedBy)
    )
  );
User.findById = (id) => new FakeQuery(() => users.get(String(id)) || null);

Claim.create = async (values) => {
  const id = String(nextClaimId++).padStart(24, '0');
  const claim = cloneClaim({
    _id: id,
    ...values,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  claims.set(id, claim);
  return claim;
};
Claim.exists = async (filter) =>
  [...claims.values()].some(
    (claim) =>
      refId(claim.item) === refId(filter.item) &&
      refId(claim.claimedBy) === refId(filter.claimedBy) &&
      claim.status === filter.status
  );
Claim.findById = (id) => new FakeQuery(() => claims.get(String(id)) || null);
Claim.find = (filter) =>
  new FakeQuery(() => [...claims.values()].filter((claim) => matchesClaim(claim, filter)));
Claim.updateMany = async (filter, update) => {
  for (const claim of claims.values()) {
    if (
      refId(claim.item) === refId(filter.item) &&
      refId(claim._id) !== refId(filter._id.$ne) &&
      claim.status === filter.status
    ) {
      claim.status = update.$set.status;
    }
  }
};

mongoose.startSession = async () => ({
  withTransaction: async (callback) => callback(),
  endSession: async () => {},
});

const app = express();
app.use(express.json());
app.use('/api/claims', claimRoutes);
app.use(errorMiddleware);
const server = app.listen(0, '127.0.0.1');
const ready = new Promise((resolve) => server.once('listening', resolve));

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  mongoose.startSession = originalStartSession;
});

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
const request = async (path, { method = 'GET', userId, body } = {}) => {
  await ready;
  const headers = {};
  if (userId) headers.authorization = `Bearer ${tokenFor(userId)}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return fetch(`http://127.0.0.1:${server.address().port}/api/claims${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};

const makeItem = (id, overrides = {}) => ({
  _id: id,
  title: 'Blue water bottle',
  type: 'found',
  status: 'active',
  location: 'Library',
  postedBy: ownerId,
  ...overrides,
  async save() {
    items.set(String(this._id), this);
    return this;
  },
});

const claimInput = (forItem = itemId) => ({
  itemId: forItem,
  message: 'I can identify this item.',
  identifyingDetails: 'A small blue mark near the lid.',
  supportingInfo: 'I have a matching purchase receipt.',
});

const reset = () => {
  items.clear();
  claims.clear();
  items.set(itemId, makeItem(itemId));
  items.set(lostItemId, makeItem(lostItemId, { type: 'lost' }));
  nextClaimId = 1;
};

test('requires authentication and validates claim submissions', async () => {
  reset();
  const unauthorized = await request('/', { method: 'POST', body: claimInput() });
  assert.equal(unauthorized.status, 401);

  const invalid = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: { ...claimInput(), message: 'short' },
  });
  assert.equal(invalid.status, 400);

  const ownItem = await request('/', {
    method: 'POST',
    userId: ownerId,
    body: claimInput(),
  });
  assert.equal(ownItem.status, 403);

  const lostItem = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(lostItemId),
  });
  assert.equal(lostItem.status, 409);

  const created = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  const result = await created.json();
  assert.equal(created.status, 201);
  assert.equal(result.data.claim.status, 'pending');
  assert.equal(result.data.claim.identifyingDetails, claimInput().identifyingDetails);
});

test('prevents duplicate pending claims and permits resubmission after cancellation', async () => {
  reset();
  const created = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  const claim = (await created.json()).data.claim;

  const duplicate = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  assert.equal(duplicate.status, 409);

  const deniedCancel = await request(`/${claim._id}/cancel`, {
    method: 'PATCH',
    userId: otherClaimantId,
  });
  assert.equal(deniedCancel.status, 403);

  const cancelled = await request(`/${claim._id}/cancel`, {
    method: 'PATCH',
    userId: claimantId,
  });
  assert.equal(cancelled.status, 200);
  assert.equal((await cancelled.json()).data.claim.status, 'cancelled');

  const resubmitted = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  assert.equal(resubmitted.status, 201);
});

test('supplies dashboard claims only to their submitter and report owner', async () => {
  reset();
  const secondItemId = 'cccccccccccccccccccccccc';
  items.set(secondItemId, makeItem(secondItemId, { postedBy: otherUserId }));

  const submitted = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  const submittedClaim = (await submitted.json()).data.claim;
  await request('/', {
    method: 'POST',
    userId: otherClaimantId,
    body: claimInput(secondItemId),
  });

  const mine = await request('/mine', { userId: claimantId });
  const myClaims = (await mine.json()).data;
  assert.equal(myClaims.length, 1);
  assert.equal(myClaims[0]._id, submittedClaim._id);
  assert.equal(myClaims[0].item.title, 'Blue water bottle');
  assert.equal(myClaims[0].claimedBy.name, 'Claimant');
  assert.equal('email' in myClaims[0].claimedBy, false);

  const received = await request('/received', { userId: ownerId });
  const receivedClaims = (await received.json()).data;
  assert.equal(receivedClaims.length, 1);
  assert.equal(receivedClaims[0]._id, submittedClaim._id);
});

test('restricts claim details and review, resolves approved items, and hides finder contact', async () => {
  reset();
  const firstResponse = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  const first = (await firstResponse.json()).data.claim;
  const secondResponse = await request('/', {
    method: 'POST',
    userId: otherClaimantId,
    body: claimInput(),
  });
  const second = (await secondResponse.json()).data.claim;

  const deniedDetails = await request(`/${first._id}`, { userId: otherUserId });
  assert.equal(deniedDetails.status, 403);

  const deniedReview = await request(`/${first._id}/review`, {
    method: 'PATCH',
    userId: otherUserId,
    body: { decision: 'approved' },
  });
  assert.equal(deniedReview.status, 403);

  const received = await request('/received', { userId: ownerId });
  assert.equal((await received.json()).data.length, 2);

  const approved = await request(`/${first._id}/review`, {
    method: 'PATCH',
    userId: ownerId,
    body: { decision: 'approved' },
  });
  assert.equal(approved.status, 200);
  assert.equal(items.get(itemId).status, 'resolved');
  assert.equal(claims.get(first._id).status, 'approved');
  assert.equal(claims.get(second._id).status, 'rejected');

  const claimantDetails = await request(`/${first._id}`, { userId: claimantId });
  const claimantClaim = (await claimantDetails.json()).data.claim;
  assert.equal(claimantClaim.finder.email, 'finder@example.test');

  const ownerDetails = await request(`/${first._id}`, { userId: ownerId });
  const ownerClaim = (await ownerDetails.json()).data.claim;
  assert.equal('finder' in ownerClaim, false);

  const anotherClaim = await request('/', {
    method: 'POST',
    userId: otherUserId,
    body: claimInput(),
  });
  assert.equal(anotherClaim.status, 409);
});

test('allows an owner to reject a pending claim without resolving the item', async () => {
  reset();
  const created = await request('/', {
    method: 'POST',
    userId: claimantId,
    body: claimInput(),
  });
  const claim = (await created.json()).data.claim;
  const rejected = await request(`/${claim._id}/review`, {
    method: 'PATCH',
    userId: ownerId,
    body: { decision: 'rejected' },
  });

  assert.equal(rejected.status, 200);
  assert.equal((await rejected.json()).data.claim.status, 'rejected');
  assert.equal(items.get(itemId).status, 'active');
});
