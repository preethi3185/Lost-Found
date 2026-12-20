process.env.JWT_SECRET = 'auth-route-tests-use-a-local-secret';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const adminOnly = require('../middleware/adminMiddleware');
const authRoutes = require('../routes/authRoutes');
const errorMiddleware = require('../middleware/errorMiddleware');

const usersByEmail = new Map();
const usersById = new Map();
let nextId = 1;

User.create = async ({ name, email, password }) => {
  if (usersByEmail.has(email)) {
    const error = new Error('Duplicate email');
    error.code = 11000;
    error.keyPattern = { email: 1 };
    throw error;
  }

  const user = {
    id: String(nextId++),
    name,
    email,
    role: 'user',
    password,
    comparePassword: async (candidate) => candidate === password,
  };
  usersByEmail.set(email, user);
  usersById.set(user.id, user);
  return user;
};

User.findOne = (filter) => ({
  select: async () => usersByEmail.get(filter.email) || null,
});
User.findById = async (id) => usersById.get(id) || null;

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use(errorMiddleware);

const server = app.listen(0, '127.0.0.1');
const ready = new Promise((resolve) => server.once('listening', resolve));

test('admin middleware rejects non-admin users', () => {
  let receivedError;
  adminOnly({ user: { role: 'user' } }, {}, (error) => {
    receivedError = error;
  });
  assert.equal(receivedError.statusCode, 403);

  let passed = false;
  adminOnly({ user: { role: 'admin' } }, {}, (error) => {
    assert.equal(error, undefined);
    passed = true;
  });
  assert.equal(passed, true);
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const request = async (path, options = {}) => {
  await ready;
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
};

test('user passwords are hashed with bcrypt cost 10', async () => {
  const password = 'abcdef';
  const user = new User({
    name: 'Hash Test',
    email: 'hash@example.com',
    password,
  });
  await User.schema.s.hooks.execPre('save', user, []);

  assert.notEqual(user.password, password);
  assert.equal(bcrypt.getRounds(user.password), 10);
  assert.equal(await user.comparePassword(password), true);
});

test('register validates input and returns a token without the password', async () => {
  const invalid = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test User',
      email: 'not-an-email',
      password: 'abc',
    }),
  });
  assert.equal(invalid.status, 400);
  const invalidBody = await invalid.json();
  assert.equal(invalidBody.success, false);

  const response = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: ' Test User ',
      email: 'TEST@example.com',
      password: 'abcdef',
      role: 'admin',
    }),
  });
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.user.name, 'Test User');
  assert.equal(result.user.email, 'test@example.com');
  assert.equal(result.user.role, 'user');
  assert.equal(Object.hasOwn(result.user, 'password'), false);
  assert.equal(typeof result.token, 'string');
});

test('duplicate registration and invalid login are rejected', async () => {
  const duplicate = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test User',
      email: 'test@example.com',
      password: 'valid-password',
    }),
  });
  assert.equal(duplicate.status, 400);
  const duplicateBody = await duplicate.json();
  assert.equal(duplicateBody.success, false);

  const invalidLogin = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'test@example.com',
      password: 'incorrect',
    }),
  });
  assert.equal(invalidLogin.status, 401);
});

test('the current-user endpoint requires a valid bearer token', async () => {
  const unauthenticated = await request('/api/auth/me');
  assert.equal(unauthenticated.status, 401);

  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'test@example.com',
      password: 'abcdef',
    }),
  });
  const { token } = await login.json();
  const authenticated = await request('/api/auth/me', {
    headers: { authorization: `Bearer ${token}` },
  });
  const result = await authenticated.json();

  assert.equal(authenticated.status, 200);
  assert.equal(result.user.email, 'test@example.com');

  const invalidToken = await request('/api/auth/me', {
    headers: { authorization: 'Bearer invalid-token' },
  });
  assert.equal(invalidToken.status, 401);
});
