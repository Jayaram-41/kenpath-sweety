import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';
import { isoFromDate, makeAgent, registerUser, resetDatabase, todayISO, truncateTables } from './helpers.js';

describe('readings', () => {
  before(async () => {
    await resetDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  it("a reading with no value answers 400 with 'Please enter a glucose value.'", async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const response = await agent.post('/api/readings').send({
      date: todayISO(),
      slot: 'morning',
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.message, 'Please enter a glucose value.');
  });

  it("39 and 601 answer 400 with 'Value must be between 40 and 600 mg/dl.', while 40 and 600 are accepted", async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const date = todayISO();

    const tooLow = await agent.post('/api/readings').send({ date, slot: 'morning', value: 39 });
    const tooHigh = await agent.post('/api/readings').send({ date, slot: 'morning', value: 601 });
    const min = await agent.post('/api/readings').send({ date, slot: 'morning', value: 40 });
    const max = await agent.post('/api/readings').send({ date, slot: 'after_breakfast', value: 600 });

    assert.equal(tooLow.status, 400);
    assert.equal(tooLow.body.error.message, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(tooHigh.status, 400);
    assert.equal(tooHigh.body.error.message, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(min.status, 201);
    assert.equal(min.body.reading.value, 40);
    assert.equal(max.status, 201);
    assert.equal(max.body.reading.value, 600);
  });

  it("a future date answers 400 with 'Date cannot be in the future.'", async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const response = await agent.post('/api/readings').send({
      date: isoFromDate(tomorrow),
      slot: 'morning',
      value: 95,
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.message, 'Date cannot be in the future.');
  });

  it("a second reading in the same slot on the same date answers 409 with 'You already have an After lunch reading for this date.'", async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const date = todayISO();
    const body = { date, slot: 'after_lunch', value: 104 };

    const first = await agent.post('/api/readings').send(body);
    const second = await agent.post('/api/readings').send({ ...body, value: 110 });

    assert.equal(first.status, 201);
    assert.equal(second.status, 409);
    assert.equal(second.body.error.message, 'You already have an After lunch reading for this date.');
  });

  it("one user cannot read or delete another user's reading: the list is empty for the second user and the delete answers 404", async () => {
    const owner = await makeAgent();
    await registerUser(owner, { email: 'owner@sweety.test' });
    const date = todayISO();
    const created = await owner.post('/api/readings').send({ date, slot: 'morning', value: 95 });
    assert.equal(created.status, 201);

    const other = await makeAgent();
    await registerUser(other, { email: 'other@sweety.test' });
    const list = await other.get(`/api/readings?date=${date}`);
    const removed = await other.delete(`/api/readings/${created.body.reading.id}`);

    assert.equal(list.status, 200);
    assert.equal(list.body.readings.length, 0);
    assert.equal(removed.status, 404);
  });
});
