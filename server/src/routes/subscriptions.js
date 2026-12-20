import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { getStorageMeta } from '../config/storage.js';
import { submitInstaPaySchema } from '../lib/validation.js';
import { requireCustomer } from '../middleware/auth.js';
import { uploadPaymentProof } from '../middleware/upload.js';

const router = Router();

router.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ plans, instaPayNumber: env.instaPayNumber });
  } catch (err) {
    next(err);
  }
});

/**
 * Customer submits an InstaPay subscription payment request with screenshot proof.
 * Always creates with status PENDING_VERIFICATION — NEVER auto-activates!
 * Server derives expectedAmount strictly from the SubscriptionPlan in DB (never trusts client amount).
 */
router.post(
  '/instapay-request',
  requireCustomer,
  uploadPaymentProof.single('screenshot'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Payment confirmation screenshot is required' });
      }

      const data = submitInstaPaySchema.parse(req.body);

      const plan = await prisma.subscriptionPlan.findUnique({
        where: { id: data.planId },
      });

      if (!plan || !plan.isActive) {
        return res.status(404).json({ error: 'Selected subscription plan is not available' });
      }

      const storageMeta = getStorageMeta(req.file.filename, 'payment-proofs');

      const result = await prisma.$transaction(async (tx) => {
        const subscription = await tx.subscription.create({
          data: {
            userId: req.user.id,
            planId: plan.id,
            status: 'PENDING_VERIFICATION',
            totalCredits: plan.mealCredits,
            usedCredits: 0,
            remainingCredits: 0,
          },
        });

        const paymentRequest = await tx.paymentRequest.create({
          data: {
            userId: req.user.id,
            planId: plan.id,
            subscriptionId: subscription.id,
            status: 'PENDING_VERIFICATION',
            expectedAmount: plan.totalPrice,
            instaPayNumber: env.instaPayNumber,
            paymentReference: data.paymentReference || null,
            customerPhone: data.customerPhone,
            notes: data.notes || null,
            proofUploads: {
              create: {
                filePath: storageMeta.path,
                storageProvider: storageMeta.provider,
                mimeType: req.file.mimetype,
                fileSize: req.file.size,
                originalName: req.file.originalname,
              },
            },
          },
          include: {
            plan: true,
            proofUploads: true,
          },
        });

        await tx.notification.create({
          data: {
            userId: req.user.id,
            titleAr: 'تم استلام طلب تفعيل الاشتراك',
            titleEn: 'Subscription Payment Request Received',
            messageAr: `تم استلام إيصال تحويل إنستا باي لباقة ${plan.nameAr} (${plan.totalPrice} ج.م). جاري المراجعة والتأكيد من الإدارة.`,
            messageEn: `Your InstaPay receipt for ${plan.nameEn} (${plan.totalPrice} EGP) has been received and is pending admin verification.`,
            type: 'PAYMENT_PENDING',
          },
        });

        return { subscription, paymentRequest };
      });

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get('/my', requireCustomer, async (req, res, next) => {
  try {
    const now = new Date();

    // Auto-mark expired subscriptions cleanly
    await prisma.subscription.updateMany({
      where: {
        userId: req.user.id,
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
      data: { status: 'EXPIRED' },
    });

    const [subscriptions, paymentRequests, creditTransactions, notifications] = await Promise.all([
      prisma.subscription.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: { plan: true },
      }),
      prisma.paymentRequest.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: { plan: true, proofUploads: true },
      }),
      prisma.creditTransaction.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const activeSubscription =
      subscriptions.find((s) => s.status === 'ACTIVE' && s.expiresAt && new Date(s.expiresAt) > now) || null;

    let daysRemaining = 0;
    if (activeSubscription?.expiresAt) {
      const diffMs = new Date(activeSubscription.expiresAt).getTime() - now.getTime();
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    res.json({
      activeSubscription,
      daysRemaining,
      subscriptions,
      paymentRequests,
      creditTransactions,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', requireCustomer, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
