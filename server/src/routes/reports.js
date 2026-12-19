import { Router } from 'express';
import { sendError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { listDaily, rangeBounds, summarize } from '../queries/reports.js';
import { MESSAGES, isValidIsoDate, todayISO } from '../validation/readingRules.js';

export const reportsRouter = Router();

const RANGES = ['daily', 'mtd', 'monthly'];

reportsRouter.use(requireAuth);

reportsRouter.get('/', async (req, res) => {
  const range = req.query.range;

  if (!RANGES.includes(range)) {
    return sendError(res, 400, 'range', 'Please choose a valid range.');
  }

  const date = req.query.date === undefined ? todayISO() : req.query.date;

  if (!isValidIsoDate(date)) {
    return sendError(res, 400, 'date', MESSAGES.badDate);
  }

  const { from, to } = rangeBounds(range, date);
  const summary = await summarize(req.user.id, from, to);

  const body = {
    range,
    from,
    to,
    count: summary.count,
    highest: summary.highest,
    lowest: summary.lowest,
    average: summary.average,
  };

  if (range === 'daily') {
    body.readings = await listDaily(req.user.id, date);
  }

  res.json(body);
});
