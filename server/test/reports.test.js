import assert from 'node:assert/strict';
import { before, beforeEach, describe, it } from 'node:test';
import { makeAgent, registerUser, resetDatabase, truncateTables } from './helpers.js';

describe('reports', () => {
  before(async () => {
    await resetDatabase();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  it('a daily report over 95, 104 and 112 answers count 3, highest 112, lowest 95, average 103.7, and lists three readings in slot order', async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const date = '2026-12-10';
    await agent.post('/api/readings').send({ date, slot: 'morning', value: 95 });
    await agent.post('/api/readings').send({ date, slot: 'after_lunch', value: 104 });
    await agent.post('/api/readings').send({ date, slot: 'after_dinner', value: 112 });

    const response = await agent.get(`/api/reports?range=daily&date=${date}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 3);
    assert.equal(response.body.highest, 112);
    assert.equal(response.body.lowest, 95);
    assert.equal(response.body.average, 103.7);
    assert.deepEqual(
      response.body.readings.map((reading) => ({ slot: reading.slot, value: reading.value })),
      [
        { slot: 'morning', value: 95 },
        { slot: 'after_lunch', value: 104 },
        { slot: 'after_dinner', value: 112 },
      ],
    );
  });

  it('a range with no readings answers count 0 and null figures', async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const response = await agent.get('/api/reports?range=daily&date=2026-06-01');

    assert.equal(response.status, 200);
    assert.equal(response.body.count, 0);
    assert.equal(response.body.highest, null);
    assert.equal(response.body.lowest, null);
    assert.equal(response.body.average, null);
  });

  it('month to date starts on the first of the month: a reading on the last day of the previous month is excluded', async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    await agent.post('/api/readings').send({ date: '2026-11-30', slot: 'morning', value: 90 });
    await agent.post('/api/readings').send({ date: '2026-12-15', slot: 'morning', value: 110 });

    const response = await agent.get('/api/reports?range=mtd&date=2026-12-15');

    assert.equal(response.status, 200);
    assert.equal(response.body.from, '2026-12-01');
    assert.equal(response.body.to, '2026-12-15');
    assert.equal(response.body.count, 1);
    assert.equal(response.body.highest, 110);
    assert.equal(response.body.lowest, 110);
  });

  it('previous month covers the whole previous month: a reading on its last day is included, one on the first of this month is not', async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    await agent.post('/api/readings').send({ date: '2026-11-30', slot: 'morning', value: 88 });
    await agent.post('/api/readings').send({ date: '2026-12-01', slot: 'morning', value: 120 });

    const response = await agent.get('/api/reports?range=monthly&date=2026-12-15');

    assert.equal(response.status, 200);
    assert.equal(response.body.from, '2026-11-01');
    assert.equal(response.body.to, '2026-11-30');
    assert.equal(response.body.count, 1);
    assert.equal(response.body.highest, 88);
    assert.equal(response.body.lowest, 88);
  });

  it("an unknown range answers 400 with field 'range'", async () => {
    const agent = await makeAgent();
    await registerUser(agent);
    const response = await agent.get('/api/reports?range=weekly&date=2026-12-15');

    assert.equal(response.status, 400);
    assert.equal(response.body.error.field, 'range');
  });
});
