import { prisma } from '../lib/prisma.js';
import { verifyAdminToken, verifyCustomerToken } from '../lib/auth.js';

function extractBearer(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function requireCustomer(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const payload = verifyCustomerToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true },
    });
    if (!user) {
      return res.status(401).json({ error: 'Customer account not found' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired customer session' });
  }
}

export async function optionalCustomer(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyCustomerToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true },
    });
    req.user = user || null;
    next();
  } catch {
    req.user = null;
    next();
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const token = extractBearer(req);
    if (!token) {
      return res.status(401).json({ error: 'Admin authentication required' });
    }
    const payload = verifyAdminToken(token);
    const admin = await prisma.admin.findUnique({
      where: { id: payload.sub },
      select: { id: true, fullName: true, email: true, role: true, isActive: true },
    });
    if (!admin || !admin.isActive) {
      return res.status(403).json({ error: 'Admin account disabled or not found' });
    }
    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session' });
  }
}
