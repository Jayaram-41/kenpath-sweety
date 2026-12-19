import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';
import { makeAgent, registerUser, resetDatabase, truncateTables } from './helpers.js';

describe('auth', () => {
  before(async () => {
    await resetDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  it('register answers 201 with the user and no password_hash, and sets a token cookie', async () => {
    const agent = await makeAgent();
    const response = await agent.post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@sweety.test',
      password: 'password12',
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.user.name, 'Ada Lovelace');
    assert.equal(response.body.user.email, 'ada@sweety.test');
    assert.equal(typeof response.body.user.id, 'number');
    assert.equal('password_hash' in response.body.user, false);
    const cookies = response.headers['set-cookie'] ?? [];
    assert.ok(cookies.some((cookie) => cookie.startsWith('token=')));
  });

  it("register with an email that already exists answers 409 with field 'email'", async () => {
    const agent = await makeAgent();
    await registerUser(agent, { email: 'ada@sweety.test' });
    const response = await agent.post('/api/auth/register').send({
      name: 'Ada Two',
      email: 'ada@sweety.test',
      password: 'password12',
    });

    assert.equal(response.status, 409);
    assert.equal(response.body.error.field, 'email');
  });

  it("login with the wrong password answers 401 with 'Email or password is incorrect.'", async () => {
    const agent = await makeAgent();
    await registerUser(agent, { email: 'ada@sweety.test', password: 'password12' });
    const response = await agent.post('/api/auth/login').send({
      email: 'ada@sweety.test',
      password: 'wrong-password',
    });

    assert.equal(response.status, 401);
    assert.equal(response.body.error.message, 'Email or password is incorrect.');
  });

  it('GET /api/readings without a cookie answers 401', async () => {
    const agent = await makeAgent();
    const response = await agent.get('/api/readings');
    assert.equal(response.status, 401);
  });
});
