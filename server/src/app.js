import cookieParser from 'cookie-parser';
import express from 'express';
import { errorHandler, sendError } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { readingsRouter } from './routes/readings.js';
import { reportsRouter } from './routes/reports.js';

export const app = express();

app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/readings', readingsRouter);
app.use('/api/reports', reportsRouter);

app.use('/api', (_req, res) => {
  sendError(res, 404, 'form', 'Not found.');
});

app.use(errorHandler);
