import bcrypt from 'bcrypt';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { sendError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { createUser, findUserByEmail, findUserById } from '../queries/users.js';

export const authRouter = Router();

const TOKEN_COOKIE = 'token';
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH =
  '$2b$10$KiFxKCoIvtf3eaaDfQOKTe.qQ0DYzao7kNBSn7fk94rivePTebv/e';

function tokenCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TOKEN_MAX_AGE_MS,
  };
}

function setTokenCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie(TOKEN_COOKIE, token, tokenCookieOptions());
}

function publicUser(user) {
  return { user: { id: user.id, name: user.name, email: user.email } };
}

function isPlausibleEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

authRouter.post('/register', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!name) {
    return sendError(res, 400, 'name', 'Please enter your name.');
  }

  if (!isPlausibleEmail(email)) {
    return sendError(res, 400, 'email', 'Please enter a valid email address.');
  }

  if (password.length < 8) {
    return sendError(res, 400, 'password', 'Password must be at least 8 characters.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await createUser({ name, email, passwordHash });
  } catch (error) {
    if (error.code === '23505') {
      return sendError(res, 409, 'email', 'An account with this email already exists.');
    }
    throw error;
  }

  setTokenCookie(res, user.id);
  res.status(201).json(publicUser(user));
});

authRouter.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  const user = await findUserByEmail(email);
  const hash = user ? user.password_hash : DUMMY_PASSWORD_HASH;
  const matches = await bcrypt.compare(password, hash);

  if (!user || !matches) {
    return sendError(res, 401, 'form', 'Email or password is incorrect.');
  }

  setTokenCookie(res, user.id);
  res.status(200).json(publicUser(user));
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(TOKEN_COOKIE, tokenCookieOptions());
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await findUserById(req.user.id);

  if (!user) {
    return sendError(res, 401, 'form', 'Please sign in to continue.');
  }

  res.json(publicUser(user));
});
