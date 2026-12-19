import jwt from 'jsonwebtoken';
import { sendError } from './errorHandler.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return sendError(res, 401, 'form', 'Please sign in to continue.');
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch {
    return sendError(res, 401, 'form', 'Please sign in to continue.');
  }
}
