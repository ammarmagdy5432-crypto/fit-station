import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signCustomerToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, type: 'customer' },
    env.customerJwtSecret,
    { expiresIn: '7d' }
  );
}

export function verifyCustomerToken(token) {
  const payload = jwt.verify(token, env.customerJwtSecret);
  if (payload.type !== 'customer') {
    throw new Error('Invalid customer token type');
  }
  return payload;
}

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin.id, email: admin.email, role: admin.role, type: 'admin' },
    env.adminJwtSecret,
    { expiresIn: '12h' }
  );
}

export function verifyAdminToken(token) {
  const payload = jwt.verify(token, env.adminJwtSecret);
  if (payload.type !== 'admin') {
    throw new Error('Invalid admin token type');
  }
  return payload;
}

export function generateResetToken() {
  const raw = crypto.randomBytes(24).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

export function hashResetToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}
