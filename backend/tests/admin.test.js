process.env.JWT_SECRET = 'admin-route-tests-use-a-local-secret';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const User = require('../models/User');
const adminRoutes = require('../routes/adminRoutes');
const itemRoutes = require('../routes/itemRoutes');
const errorMiddleware = require('../middleware/errorMiddleware');

const adminId = '111111111111111111111111';
const userId = '222222222222222222222222';
const otherId = '333333333333333333333333';
const itemId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const flaggedItemId = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const removedItemId = 'cccccccccccccccccccccccc';
const users = new Map([
  [adminId, { _id: adminId, id: adminId, name: 'Admin', email: 'admin@example.test', role: 'admin', password: 'secret' }],
  [userId, { _id: userId, id: userId, name: 'Member', email: 'member@example.test', role: 'user', password: 'secret' }],
  [otherId, { _id: otherId, id: otherId, name: 'Other', email: 'other@example.test', role: 'user', password: 'secret' }],
]);
const items = new Map();
const claims = [{ _id: 'dddddddddddddddddddddddd', item: itemId, claimedBy: userId, status: 'pending' }];

const refId = (value) => String(value?._id || value);
const cloneItem = (item) => ({
  ...item,
  set(updates) {
    Object.assign(this, updates);
  },
  async save() {
    items.set(String(this._id), this);
    return this;
  },
  async populate() {
    const poster = users.get(refId(this.postedBy));
    if (poster) this.postedBy = { _id: poster._id, name: poster.name };
    return this;
  },
});

class FakeQuery {
  constructor(getResult, transform = (record) => ({ ...record })) {
    this.getResult = getResult;
    this.transform = transform;
    this.populatePoster = false;
  }

  sort() {
    return this;
  }

  select() {
    return this;
  }

  populate() {
    this.populatePoster = true;
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve()
      .then(async () => {
        const result = this.getResult();
        const transformRecord = (record) => {
          const transformed = this.transform(record);
          if (this.populatePoster && transformed.postedBy) {
            const poster = users.get(refId(transformed.postedBy));
            if (poster) transformed.postedBy = { _id: poster._id, name: poster.name };
          }
          return transformed;
        };
        return Array.isArray(result)
          ? result.map(transformRecord)
          : result
            ? transformRecord(result)
            : result;
      })
      .then(resolve, reject);
  }
}

User.findById = (id) => new FakeQuery(() => users.get(String(id)));
User.find = () => new FakeQuery(() => [...users.values()]);
User.countDocuments = async () => users.size;
Item.findById = (id) => new FakeQuery(() => items.get(String(id)), cloneItem);
Item.find = (filter) =>
  new FakeQuery(
    () =>
      [...items.values()].filter(
        (item) => filter.isFlagged === undefined || item.isFlagged === filter.isFlagged
      ),
    cloneItem
  );
Item.countDocuments = async (filter = {}) =>
  [...items.values()].filter((item) => {
    if (filter.isFlagged !== undefined && item.isFlagged !== filter.isFlagged) return false;
    if (filter.status?.$in && !filter.status.$in.includes(item.status)) return false;
    return true;
  }).length;
Claim.find = () => new FakeQuery(() => claims);
Claim.countDocuments = async (filter) =>
  claims.filter((claim) => claim.status === filter.status).length;

const reset = () => {
  items.clear();
  items.set(itemId, makeItem(itemId, userId));
  items.set(flaggedItemId, makeItem(flaggedItemId, otherId, { isFlagged: true }));
  items.set(removedItemId, makeItem(removedItemId, otherId, { status: 'removed' }));
};

function makeItem(id, owner, overrides = {}) {
  return {
    _id: id,
    title: `Report ${id.slice(0, 4)}`,
    type: 'found',
    category: 'Other',
    status: 'active',
    isFlagged: false,
    postedBy: owner,
    createdAt: new Date(),
    ...overrides,
  };
}

const app = express();
app.use(express.json());
app.use('/api/items', itemRoutes);
app.use('/api/admin', adminRoutes);
app.use(errorMiddleware);
const server = app.listen(0, '127.0.0.1');
const ready = new Promise((resolve) => server.once('listening', resolve));

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
const request = async (path, { method = 'GET', user, body } = {}) => {
  await ready;
  const headers = {};
  if (user) headers.authorization = `Bearer ${tokenFor(user)}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};

test('protects admin APIs and provides summary, users, items, and claims', async () => {
  reset();
  assert.equal((await request('/api/admin/summary')).status, 401);
  for (const path of ['/summary', '/users', '/items', '/claims']) {
    const response = await request(`/api/admin${path}`, { user: userId });
    assert.equal(response.status, 403);
  }

  const summaryResponse = await request('/api/admin/summary', { user: adminId });
  const summary = (await summaryResponse.json()).data.summary;
  assert.equal(summaryResponse.status, 200);
  assert.deepEqual(summary, {
    users: 3,
    activeItems: 2,
    pendingClaims: 1,
    flaggedItems: 1,
  });

  const userResponse = await request('/api/admin/users', { user: adminId });
  const userList = (await userResponse.json()).data;
  assert.equal(userList.length, 3);
  assert.equal('password' in userList[0], false);

  const allItemsResponse = await request('/api/admin/items', { user: adminId });
  const allItems = (await allItemsResponse.json()).data;
  assert.equal(allItems.length, 3);
  assert.equal(allItems[0].postedBy.name, 'Member');

  const flaggedResponse = await request('/api/admin/items?flagged=true', { user: adminId });
  const flagged = (await flaggedResponse.json()).data;
  assert.deepEqual(flagged.map((item) => item._id), [flaggedItemId]);

  const claimsResponse = await request('/api/admin/claims', { user: adminId });
  assert.equal((await claimsResponse.json()).data.length, 1);
});

test('lets logged-in users flag reports and lets admins moderate or remove them', async () => {
  reset();
  const ownFlag = await request(`/api/items/${itemId}/flag`, {
    method: 'POST',
    user: userId,
  });
  assert.equal(ownFlag.status, 403);

  const flagged = await request(`/api/items/${itemId}/flag`, {
    method: 'POST',
    user: otherId,
  });
  assert.equal(flagged.status, 200);
  assert.equal(items.get(itemId).isFlagged, true);

  const deniedModeration = await request(`/api/admin/items/${itemId}/status`, {
    method: 'PATCH',
    user: userId,
    body: { status: 'removed', isFlagged: false },
  });
  assert.equal(deniedModeration.status, 403);

  const invalidStatus = await request(`/api/admin/items/${itemId}/status`, {
    method: 'PATCH',
    user: adminId,
    body: { status: 'banned' },
  });
  assert.equal(invalidStatus.status, 400);

  const removed = await request(`/api/admin/items/${itemId}/status`, {
    method: 'PATCH',
    user: adminId,
    body: { status: 'removed', isFlagged: false },
  });
  assert.equal(removed.status, 200);
  assert.equal(items.get(itemId).status, 'removed');
  assert.equal(items.get(itemId).isFlagged, false);

  const restored = await request(`/api/admin/items/${itemId}/status`, {
    method: 'PATCH',
    user: adminId,
    body: { status: 'active' },
  });
  assert.equal(restored.status, 200);
  assert.equal(items.get(itemId).status, 'active');
});
