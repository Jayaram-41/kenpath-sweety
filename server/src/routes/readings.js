import { Router } from 'express';
import { sendError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  countForDay,
  existsForSlot,
  findById,
  insert,
  listForDay,
  remove,
  update,
} from '../queries/readings.js';
import {
  MAX_PER_DAY,
  MESSAGES,
  isValidIsoDate,
  slotLabel,
  todayISO,
  validateReading,
} from '../validation/readingRules.js';

export const readingsRouter = Router();

readingsRouter.use(requireAuth);

function presentReading(row) {
  return {
    id: row.id,
    slot: row.slot,
    value: row.value,
    date: row.reading_date,
  };
}

function parseReadingId(param) {
  if (typeof param !== 'string' || !/^[1-9]\d*$/.test(param)) {
    return null;
  }
  return Number(param);
}

function duplicateError(slot) {
  return { field: 'slot', message: MESSAGES.duplicate(slotLabel(slot)) };
}

readingsRouter.get('/', async (req, res) => {
  const date = req.query.date === undefined ? todayISO() : req.query.date;

  if (!isValidIsoDate(date)) {
    return sendError(res, 400, 'date', MESSAGES.badDate);
  }

  const rows = await listForDay(req.user.id, date);
  res.json({
    date,
    readings: rows.map((row) => ({
      id: row.id,
      slot: row.slot,
      value: row.value,
    })),
  });
});

readingsRouter.post('/', async (req, res) => {
  const date = req.body?.date;
  const slot = req.body?.slot;
  const value = req.body?.value;
  const error = validateReading({ date, slot, value });

  if (error) {
    return sendError(res, 400, error.field, error.message);
  }

  const numericValue = Number(value);

  if (await existsForSlot(req.user.id, date, slot)) {
    const duplicate = duplicateError(slot);
    return sendError(res, 409, duplicate.field, duplicate.message);
  }

  if ((await countForDay(req.user.id, date)) >= MAX_PER_DAY) {
    return sendError(res, 409, 'form', MESSAGES.perDay);
  }

  try {
    const row = await insert(req.user.id, { date, slot, value: numericValue });
    res.status(201).json({ reading: presentReading(row) });
  } catch (err) {
    if (err.code === '23505') {
      const duplicate = duplicateError(slot);
      return sendError(res, 409, duplicate.field, duplicate.message);
    }
    throw err;
  }
});

readingsRouter.put('/:id', async (req, res) => {
  const id = parseReadingId(req.params.id);
  if (id === null) {
    return sendError(res, 404, 'form', 'Reading not found.');
  }

  const stored = await findById(req.user.id, id);
  if (!stored) {
    return sendError(res, 404, 'form', 'Reading not found.');
  }

  const merged = {
    date: req.body?.date !== undefined ? req.body.date : stored.reading_date,
    slot: req.body?.slot !== undefined ? req.body.slot : stored.slot,
    value: req.body?.value !== undefined ? req.body.value : stored.value,
  };

  const error = validateReading(merged);
  if (error) {
    return sendError(res, 400, error.field, error.message);
  }

  const numericValue = Number(merged.value);

  if (await existsForSlot(req.user.id, merged.date, merged.slot, id)) {
    const duplicate = duplicateError(merged.slot);
    return sendError(res, 409, duplicate.field, duplicate.message);
  }

  try {
    const row = await update(req.user.id, id, {
      date: merged.date,
      slot: merged.slot,
      value: numericValue,
    });
    res.json({ reading: presentReading(row) });
  } catch (err) {
    if (err.code === '23505') {
      const duplicate = duplicateError(merged.slot);
      return sendError(res, 409, duplicate.field, duplicate.message);
    }
    throw err;
  }
});

readingsRouter.delete('/:id', async (req, res) => {
  const id = parseReadingId(req.params.id);
  if (id === null) {
    return sendError(res, 404, 'form', 'Reading not found.');
  }

  const deleted = await remove(req.user.id, id);
  if (!deleted) {
    return sendError(res, 404, 'form', 'Reading not found.');
  }

  res.status(204).end();
});
