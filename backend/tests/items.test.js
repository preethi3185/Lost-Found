process.env.JWT_SECRET = 'item-route-tests-use-a-local-secret';

const assert = require('node:assert/strict');
const { unlink } = require('node:fs/promises');
const path = require('node:path');
const { after, test } = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');
const Item = require('../models/Item');
const User = require('../models/User');
const categories = require('../utils/categories');
const { ITEM_UPLOAD_DIRECTORY } = require('../middleware/itemImageUpload');
const itemRoutes = require('../routes/itemRoutes');
const errorMiddleware = require('../middleware/errorMiddleware');

const ownerId = '111111111111111111111111';
const otherId = '222222222222222222222222';
const adminId = '333333333333333333333333';
const users = new Map([
  [ownerId, { _id: ownerId, id: ownerId, name: 'Owner', email: 'owner@example.test', role: 'user' }],
  [otherId, { _id: otherId, id: otherId, name: 'Other', email: 'other@example.test', role: 'user' }],
  [adminId, { _id: adminId, id: adminId, name: 'Admin', email: 'admin@example.test', role: 'admin' }],
]);
const records = new Map();
const uploadedImageUrls = [];
let nextId = 1;

const idFor = (number) => String(number).padStart(24, '0');
const ownerKey = (postedBy) => String(postedBy?._id || postedBy);

const matches = (item, filter) => {
  if (filter.postedBy && ownerKey(item.postedBy) !== ownerKey(filter.postedBy)) {
    return false;
  }
  if (filter.status?.$in && !filter.status.$in.includes(item.status)) {
    return false;
  }
  if (filter.type && item.type !== filter.type) return false;
  if (filter.category && item.category !== filter.category) return false;
  if (
    filter.location &&
    !new RegExp(filter.location.$regex, filter.location.$options).test(item.location)
  ) {
    return false;
  }
  if (
    filter.$or &&
    !filter.$or.some((condition) => {
      const [field, expression] = Object.entries(condition)[0];
      return new RegExp(expression.$regex, expression.$options).test(item[field]);
    })
  ) {
    return false;
  }
  return true;
};

const makeItem = (values) => ({
  ...values,
  async populate() {
    const user = users.get(ownerKey(this.postedBy));
    if (user) this.postedBy = { _id: user._id, name: user.name };
    return this;
  },
  set(updates) {
    Object.assign(this, updates);
  },
  async save() {
    records.set(String(this._id), this);
    return this;
  },
});

class FakeQuery {
  constructor(getResult) {
    this.getResult = getResult;
    this.sortOrder = null;
    this.skipCount = 0;
    this.maxResults = Infinity;
    this.populatePoster = false;
  }

  sort(order) {
    this.sortOrder = order;
    return this;
  }

  skip(count) {
    this.skipCount = count;
    return this;
  }

  limit(count) {
    this.maxResults = count;
    return this;
  }

  populate() {
    this.populatePoster = true;
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve()
      .then(async () => {
        let result = this.getResult();
        if (Array.isArray(result)) {
          result = [...result];
          if (this.sortOrder?.createdAt === -1) {
            result.sort((left, right) => right.createdAt - left.createdAt);
          }
          result = result.slice(this.skipCount, this.skipCount + this.maxResults);
          if (this.populatePoster) {
            await Promise.all(result.map((item) => item.populate('postedBy', 'name')));
          }
        } else if (result && this.populatePoster) {
          await result.populate('postedBy', 'name');
        }
        return result;
      })
      .then(resolve, reject);
  }
}

Item.create = async (values) => {
  const id = idFor(nextId++);
  const item = makeItem({
    _id: id,
    ...values,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  records.set(id, item);
  return item;
};
Item.find = (filter) =>
  new FakeQuery(() => [...records.values()].filter((item) => matches(item, filter)));
Item.findById = (id) => new FakeQuery(() => records.get(String(id)) || null);
Item.countDocuments = async (filter) =>
  [...records.values()].filter((item) => matches(item, filter)).length;
User.findById = async (id) => users.get(String(id)) || null;

const app = express();
app.use(express.json());
app.use(
  '/uploads/items',
  express.static(ITEM_UPLOAD_DIRECTORY, {
    dotfiles: 'deny',
    index: false,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);
app.use('/api/items', itemRoutes);
app.use(errorMiddleware);

const server = app.listen(0, '127.0.0.1');
const ready = new Promise((resolve) => server.once('listening', resolve));

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await Promise.all(
    uploadedImageUrls.map((imageUrl) =>
      unlink(path.join(ITEM_UPLOAD_DIRECTORY, path.basename(imageUrl)))
    )
  );
});

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

const request = async (path, { method = 'GET', userId, body, formData, ...options } = {}) => {
  await ready;
  const headers = { ...options.headers };
  if (userId) headers.authorization = `Bearer ${tokenFor(userId)}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return fetch(`http://127.0.0.1:${server.address().port}/api/items${path}`, {
    ...options,
    method,
    headers,
    body: formData || (body === undefined ? undefined : JSON.stringify(body)),
  });
};

const validItem = (overrides = {}) => ({
  title: 'Blue water bottle',
  description: 'A blue bottle left near the library entrance.',
  category: 'Other',
  type: 'found',
  location: 'Library',
  eventDate: new Date().toISOString(),
  ...overrides,
});

test('creates lost and found items with verified ownership and forced status', async () => {
  const invalid = await request('/', {
    method: 'POST',
    userId: ownerId,
    body: validItem({ title: 'x', eventDate: '2999-01-01T00:00:00.000Z' }),
  });
  assert.equal(invalid.status, 400);
  assert.equal(records.size, 0);

  for (const invalidFields of [
    { category: 'Unknown category' },
    { type: 'unknown' },
    { location: '   ' },
    { eventDate: 'not-a-date' },
  ]) {
    const invalidFieldResponse = await request('/', {
      method: 'POST',
      userId: ownerId,
      body: validItem(invalidFields),
    });
    assert.equal(invalidFieldResponse.status, 400);
  }
  assert.equal(records.size, 0);

  const lostResponse = await request('/', {
    method: 'POST',
    userId: ownerId,
    body: validItem({
      type: 'lost',
      postedBy: otherId,
      status: 'removed',
      isFlagged: true,
    }),
  });
  const lostResult = await lostResponse.json();
  assert.equal(lostResponse.status, 201);
  assert.equal(lostResult.data.item.type, 'lost');
  assert.equal(lostResult.data.item.status, 'active');
  assert.equal(lostResult.data.item.isFlagged, false);
  assert.equal(lostResult.data.item.postedBy._id, ownerId);
  assert.equal('email' in lostResult.data.item.postedBy, false);

  const foundResponse = await request('/', {
    method: 'POST',
    userId: ownerId,
    body: validItem(),
  });
  assert.equal(foundResponse.status, 201);
  assert.equal((await foundResponse.json()).data.item.type, 'found');
});

test('lists active items newest first with pagination and scopes mine to the owner', async () => {
  records.clear();
  const createdAt = (day) => new Date(`2026-01-${String(day).padStart(2, '0')}T00:00:00Z`);
  for (let day = 1; day <= 5; day += 1) {
    const id = idFor(100 + day);
    records.set(
      id,
      makeItem({
        _id: id,
        title: `Item ${day}`,
        description: 'A sufficiently long item description.',
        category: 'Other',
        type: 'lost',
        location: 'Town',
        eventDate: createdAt(day),
        createdAt: createdAt(day),
        postedBy: day <= 3 ? ownerId : otherId,
        status: day === 5 ? 'removed' : 'active',
      })
    );
  }

  const pageResponse = await request('/?page=2&limit=2');
  const page = await pageResponse.json();
  assert.equal(pageResponse.status, 200);
  assert.deepEqual(page.data.map((item) => item.title), ['Item 2', 'Item 1']);
  assert.equal(page.page, 2);
  assert.equal(page.totalPages, 2);
  assert.equal(page.total, 4);

  const mineResponse = await request('/mine', { userId: ownerId });
  const mine = await mineResponse.json();
  assert.equal(mineResponse.status, 200);
  assert.deepEqual(mine.data.map((item) => item.title), ['Item 3', 'Item 2', 'Item 1']);
});

test('returns categories and combines escaped text and exact filters', async () => {
  records.clear();
  const items = [
    {
      id: idFor(401),
      title: 'Bottle',
      description: 'Blue metal bottle',
      category: 'Electronics',
      type: 'found',
      location: 'C++ (North)',
    },
    {
      id: idFor(402),
      title: 'Keys',
      description: 'A wallet was found nearby',
      category: 'Keys',
      type: 'lost',
      location: 'North',
    },
    {
      id: idFor(403),
      title: 'Bottle',
      description: 'Reusable container',
      category: 'Electronics',
      type: 'lost',
      location: 'C++ North',
    },
  ];
  items.forEach((value, index) => {
    records.set(
      value.id,
      makeItem({
        _id: value.id,
        ...value,
        postedBy: ownerId,
        status: 'active',
        eventDate: new Date(),
        createdAt: new Date(Date.UTC(2026, 0, index + 1)),
      })
    );
  });

  const categoryResponse = await request('/categories');
  const categoryResult = await categoryResponse.json();
  assert.equal(categoryResponse.status, 200);
  assert.deepEqual(categoryResult.data.categories, categories);

  const combined = await request(
    '/?search=bottle&type=found&category=Electronics&location=C%2B%2B%20%28North%29'
  );
  const combinedResult = await combined.json();
  assert.equal(combined.status, 200);
  assert.deepEqual(combinedResult.data.map((item) => item.title), ['Bottle']);
  assert.equal(combinedResult.total, 1);

  const descriptionSearch = await request('/?search=wallet');
  const descriptionResult = await descriptionSearch.json();
  assert.deepEqual(descriptionResult.data.map((item) => item.title), ['Keys']);

  const noMatches = await request('/?search=no-such-item');
  const noMatchesResult = await noMatches.json();
  assert.equal(noMatches.status, 200);
  assert.deepEqual(noMatchesResult.data, []);
  assert.equal(noMatchesResult.total, 0);

  const literalRegexSearch = await request('/?search=.');
  assert.equal((await literalRegexSearch.json()).total, 0);
});

test('accepts valid image uploads and rejects unsupported, spoofed, and oversized files', async () => {
  const png = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png, 0);
  Buffer.from('IHDR', 'ascii').copy(png, 12);
  const validForm = new FormData();
  for (const [key, value] of Object.entries(validItem())) validForm.append(key, value);
  validForm.append('image', new Blob([png], { type: 'image/png' }), 'report.png');

  const uploaded = await request('/', {
    method: 'POST',
    userId: ownerId,
    formData: validForm,
  });
  const uploadedResult = await uploaded.json();
  assert.equal(uploaded.status, 201);
  assert.match(uploadedResult.data.item.imageUrl, /^\/uploads\/items\/[0-9a-f-]+\.png$/);
  uploadedImageUrls.push(uploadedResult.data.item.imageUrl);

  const imageResponse = await fetch(
    `http://127.0.0.1:${server.address().port}${uploadedResult.data.item.imageUrl}`
  );
  assert.equal(imageResponse.status, 200);
  assert.equal(imageResponse.headers.get('content-type'), 'image/png');
  assert.equal(imageResponse.headers.get('x-content-type-options'), 'nosniff');

  const additionalFormats = [
    {
      mimeType: 'image/jpeg',
      filename: 'report.jpg',
      bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0xff, 0xd9]),
    },
    {
      mimeType: 'image/webp',
      filename: 'report.webp',
      bytes: (() => {
        const buffer = Buffer.alloc(12);
        buffer.write('RIFF', 0, 'ascii');
        buffer.writeUInt32LE(4, 4);
        buffer.write('WEBP', 8, 'ascii');
        return buffer;
      })(),
    },
  ];
  for (const format of additionalFormats) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(validItem())) formData.append(key, value);
    formData.append(
      'image',
      new Blob([format.bytes], { type: format.mimeType }),
      format.filename
    );
    const response = await request('/', {
      method: 'POST',
      userId: ownerId,
      formData,
    });
    const result = await response.json();
    assert.equal(response.status, 201);
    assert.ok(result.data.item.imageUrl.endsWith(`.${format.filename.split('.').pop()}`));
    uploadedImageUrls.push(result.data.item.imageUrl);
  }

  const updateForm = new FormData();
  updateForm.append('title', 'Updated image report');
  updateForm.append('image', new Blob([png], { type: 'image/png' }), 'updated.png');
  const updated = await request(`/${uploadedResult.data.item._id}`, {
    method: 'PATCH',
    userId: ownerId,
    formData: updateForm,
  });
  const updatedResult = await updated.json();
  assert.equal(updated.status, 200);
  assert.notEqual(updatedResult.data.item.imageUrl, uploadedResult.data.item.imageUrl);
  uploadedImageUrls.push(updatedResult.data.item.imageUrl);

  const unsupportedForm = new FormData();
  for (const [key, value] of Object.entries(validItem())) unsupportedForm.append(key, value);
  unsupportedForm.append(
    'image',
    new Blob(['<svg></svg>'], { type: 'image/svg+xml' }),
    'report.svg'
  );
  const unsupported = await request('/', {
    method: 'POST',
    userId: ownerId,
    formData: unsupportedForm,
  });
  assert.equal(unsupported.status, 400);

  const spoofedForm = new FormData();
  for (const [key, value] of Object.entries(validItem())) spoofedForm.append(key, value);
  spoofedForm.append('image', new Blob(['not a png'], { type: 'image/png' }), 'report.png');
  const spoofed = await request('/', {
    method: 'POST',
    userId: ownerId,
    formData: spoofedForm,
  });
  assert.equal(spoofed.status, 400);

  const oversizedForm = new FormData();
  for (const [key, value] of Object.entries(validItem())) oversizedForm.append(key, value);
  oversizedForm.append(
    'image',
    new Blob([Buffer.alloc(2 * 1024 * 1024 + 1)], { type: 'image/png' }),
    'large.png'
  );
  const oversized = await request('/', {
    method: 'POST',
    userId: ownerId,
    formData: oversizedForm,
  });
  assert.equal(oversized.status, 413);
});

test('validates IDs and returns not-found for missing or removed items', async () => {
  const invalid = await request('/not-an-id');
  assert.equal(invalid.status, 400);

  const missing = await request(`/${idFor(999)}`);
  assert.equal(missing.status, 404);

  const removedId = idFor(200);
  records.set(removedId, makeItem({ _id: removedId, postedBy: ownerId, status: 'removed' }));
  const removed = await request(`/${removedId}`);
  assert.equal(removed.status, 404);
});

test('only owners and admins can update or remove items', async () => {
  records.clear();
  const id = idFor(300);
  records.set(
    id,
    makeItem({
      _id: id,
      title: 'Original bottle',
      description: 'A sufficiently long item description.',
      category: 'Other',
      type: 'found',
      location: 'Library',
      eventDate: new Date(),
      createdAt: new Date(),
      postedBy: ownerId,
      status: 'active',
      isFlagged: false,
    })
  );

  const denied = await request(`/${id}`, {
    method: 'PATCH',
    userId: otherId,
    body: { title: 'Other user edit' },
  });
  assert.equal(denied.status, 403);
  assert.equal(records.get(id).title, 'Original bottle');

  const protectedField = await request(`/${id}`, {
    method: 'PATCH',
    userId: ownerId,
    body: { status: 'removed' },
  });
  assert.equal(protectedField.status, 400);

  const updated = await request(`/${id}`, {
    method: 'PATCH',
    userId: ownerId,
    body: { title: 'Updated bottle' },
  });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).data.item.title, 'Updated bottle');

  const removedByOther = await request(`/${id}`, {
    method: 'DELETE',
    userId: otherId,
  });
  assert.equal(removedByOther.status, 403);

  const removedByAdmin = await request(`/${id}`, {
    method: 'DELETE',
    userId: adminId,
  });
  assert.equal(removedByAdmin.status, 200);
  assert.equal(records.get(id).status, 'removed');
});
