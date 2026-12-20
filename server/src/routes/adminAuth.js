import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { signAdminToken, verifyPassword } from '../lib/auth.js';
import { adminSigninSchema } from '../lib/validation.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const data = adminSigninSchema.parse(req.body);
    const admin = await prisma.admin.findUnique({ where: { email: data.email } });
    if (!admin || !admin.isActive) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const valid = await verifyPassword(data.password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const token = signAdminToken(admin);
    res.json({
      admin: {
        id: admin.id,
        fullName: admin.fullName,
        email: admin.email,
        role: admin.role,
      },
      token,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

export default router;
