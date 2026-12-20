import { Router } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import {
  generateResetToken,
  hashPassword,
  hashResetToken,
  signCustomerToken,
  verifyPassword,
} from '../lib/auth.js';
import {
  forgotPasswordSchema,
  profileUpdateSchema,
  resetPasswordSchema,
  signinSchema,
  signupSchema,
} from '../lib/validation.js';
import { requireCustomer } from '../middleware/auth.js';

const router = Router();

router.post('/signup', async (req, res, next) => {
  try {
    const data = signupSchema.parse(req.body);
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: data.email, mode: 'insensitive' } },
          { phone: data.phone },
        ],
      },
    });
    if (existing) {
      const isEmailMatch = existing.email.toLowerCase() === data.email.toLowerCase();
      return res.status(409).json({
        errorCode: isEmailMatch ? 'EMAIL_EXISTS' : 'PHONE_EXISTS',
        error: isEmailMatch ? 'Email is already registered' : 'Phone number is already registered',
      });
    }

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        passwordHash,
        preferredLanguage: data.preferredLanguage,
      },
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true },
    });

    const token = signCustomerToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/signin', async (req, res, next) => {
  try {
    const data = signinSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signCustomerToken(user);
    res.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        preferredLanguage: user.preferredLanguage,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/google-config', (_req, res) => {
  res.json({
    enabled: Boolean(env.googleClientId),
    clientId: env.googleClientId || null,
  });
});

router.post('/google', async (req, res, next) => {
  try {
    if (!env.googleClientId) {
      return res.status(503).json({
        error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to server/.env.',
      });
    }
    const credential = String(req.body?.credential || '').trim();
    const preferredLanguage = req.body?.preferredLanguage === 'en' ? 'en' : 'ar';
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token is required' });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Invalid Google sign-in token' });
    }
    const payload = await verifyRes.json();

    if (payload.aud !== env.googleClientId) {
      return res.status(401).json({ error: 'Google token audience mismatch' });
    }
    if (payload.email_verified !== 'true' || !payload.email) {
      return res.status(401).json({ error: 'Google email is not verified' });
    }

    const email = String(payload.email).trim().toLowerCase();
    const fullName = String(payload.name || email.split('@')[0]).trim().slice(0, 100);

    let user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true },
    });

    if (!user) {
      const randomSecret = crypto.randomBytes(24).toString('hex');
      const passwordHash = await hashPassword(randomSecret);
      const placeholderPhone = `gmail-${crypto.randomBytes(5).toString('hex')}`;
      user = await prisma.user.create({
        data: {
          fullName,
          email,
          phone: placeholderPhone,
          passwordHash,
          preferredLanguage,
        },
        select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true },
      });
    }

    const token = signCustomerToken(user);
    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.json({ success: true });
});

router.get('/me', requireCustomer, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        preferredLanguage: true,
        createdAt: true,
        addresses: { orderBy: { isDefault: 'desc' } },
      },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', requireCustomer, async (req, res, next) => {
  try {
    const data = profileUpdateSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.json({
        message: 'If an account matches this email, password reset instructions have been prepared.',
      });
    }

    const { raw, hash } = generateResetToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hash, expiresAt },
    });

    // In production, deliver `raw` via transactional email provider (SMTP/Resend).
    // In development/testing, return resetTokenPreview so the flow can be tested end-to-end.
    res.json({
      message: 'Password reset token created.',
      ...(process.env.NODE_ENV !== 'production' ? { resetTokenPreview: raw } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, newPassword } = resetPasswordSchema.parse(req.body);
    const tokenHash = hashResetToken(token);

    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
