import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { prisma } from '../lib/prisma.js';
import { verifyPassword } from '../lib/auth.js';
import {
  adminCreditAdjustmentSchema,
  adminExtendSubscriptionSchema,
  adminOrderStatusSchema,
  adminPlanSchema,
  adminProductSchema,
} from '../lib/validation.js';
import { requireAdmin } from '../middleware/auth.js';
import { PROOFS_DIR, uploadProductImage } from '../middleware/upload.js';
import { getStorageMeta } from '../config/storage.js';
import { invalidateCatalogCache } from '../lib/cache.js';

const router = Router();

router.use(requireAdmin);

// ==================== DASHBOARD OVERVIEW ====================
router.get('/overview', async (_req, res, next) => {
  try {
    const now = new Date();
    const [
      totalCustomers,
      totalOrders,
      activeSubscriptions,
      pendingPayments,
      expiredSubscriptions,
      orderRevenueAgg,
      subRevenueAgg,
      recentOrders,
      recentPendingPayments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.order.count(),
      prisma.subscription.count({ where: { status: 'ACTIVE', expiresAt: { gt: now } } }),
      prisma.paymentRequest.count({ where: { status: 'PENDING_VERIFICATION' } }),
      prisma.subscription.count({
        where: { OR: [{ status: 'EXPIRED' }, { status: 'ACTIVE', expiresAt: { lte: now } }] },
      }),
      prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      prisma.paymentRequest.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { expectedAmount: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { items: true },
      }),
      prisma.paymentRequest.findMany({
        where: { status: 'PENDING_VERIFICATION' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true } },
          plan: true,
          proofUploads: true,
        },
      }),
    ]);

    const orderRevenue = Number(orderRevenueAgg._sum.totalAmount || 0);
    const subscriptionRevenue = Number(subRevenueAgg._sum.expectedAmount || 0);
    const totalRevenue = Number((orderRevenue + subscriptionRevenue).toFixed(2));

    res.json({
      kpis: {
        totalCustomers,
        totalOrders,
        totalRevenue,
        orderRevenue,
        subscriptionRevenue,
        activeSubscriptions,
        pendingPayments,
        expiredSubscriptions,
      },
      recentOrders,
      recentPendingPayments,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== PRIVATE PAYMENT PROOF VIEWER ====================
router.get('/payment-proofs/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(PROOFS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Payment proof file not found' });
  }
  res.sendFile(fullPath);
});

// ==================== INSTAPAY PAYMENT VERIFICATION ====================
router.get('/payments', async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status) : undefined;
    const where = status && status !== 'ALL' ? { status } : {};

    const payments = await prisma.paymentRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        plan: true,
        subscription: true,
        proofUploads: true,
        reviewedByAdmin: { select: { id: true, fullName: true, email: true } },
      },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/confirm', async (req, res, next) => {
  try {
    const paymentId = req.params.id;
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.paymentRequest.findUnique({
        where: { id: paymentId },
        include: { plan: true, subscription: true, user: true },
      });

      if (!payment) {
        const err = new Error('Payment request not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.status !== 'PENDING_VERIFICATION') {
        const err = new Error(`Payment request already processed (${payment.status})`);
        err.statusCode = 409;
        throw err;
      }

      const activatedAt = new Date();
      const durationDays = payment.plan.durationDays || 30;
      const expiresAt = new Date(activatedAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
      const grantedCredits = payment.plan.mealCredits;

      const updatedPayment = await tx.paymentRequest.update({
        where: { id: payment.id },
        data: {
          status: 'CONFIRMED',
          reviewedByAdminId: req.admin.id,
          reviewedAt: activatedAt,
        },
      });

      const updatedSub = await tx.subscription.update({
        where: { id: payment.subscriptionId },
        data: {
          status: 'ACTIVE',
          activatedAt,
          expiresAt,
          totalCredits: grantedCredits,
          usedCredits: 0,
          remainingCredits: grantedCredits,
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId: payment.userId,
          subscriptionId: updatedSub.id,
          type: 'SUBSCRIPTION_ACTIVATION',
          amount: grantedCredits,
          balanceBefore: 0,
          balanceAfter: grantedCredits,
          reason: `InstaPay payment confirmed for ${payment.plan.nameEn}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: payment.userId,
          titleAr: 'تم تفعيل اشتراكك بنجاح!',
          titleEn: 'Your Subscription Is Now Active!',
          messageAr: `تم تأكيد دفعتك وإضافة ${grantedCredits} رصيداً للوجبات إلى حسابك، صالح لمدة ${durationDays} ${durationDays >= 11 ? 'يوماً' : 'أيام'} حتى ${expiresAt.toLocaleDateString('ar-EG')}.`,
          messageEn: `Payment verified! ${grantedCredits} meal credits have been added to your account, valid for ${durationDays} days until ${expiresAt.toLocaleDateString('en-GB')}.`,
          type: 'SUBSCRIPTION_ACTIVATED',
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: req.admin.id,
          targetUserId: payment.userId,
          action: 'CONFIRM_INSTAPAY_PAYMENT',
          previousBalance: 0,
          newBalance: grantedCredits,
          adjustmentAmount: grantedCredits,
          reason: `Confirmed InstaPay payment ${payment.id} (${payment.expectedAmount} EGP) for ${payment.plan.nameEn}`,
          metadata: { paymentRequestId: payment.id, subscriptionId: updatedSub.id },
        },
      });

      return { payment: updatedPayment, subscription: updatedSub };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/reject', async (req, res, next) => {
  try {
    const paymentId = req.params.id;
    const reason = String(req.body?.reason || 'Payment could not be verified').trim();

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.paymentRequest.findUnique({
        where: { id: paymentId },
        include: { plan: true },
      });

      if (!payment) {
        const err = new Error('Payment request not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.status !== 'PENDING_VERIFICATION') {
        const err = new Error(`Payment request already processed (${payment.status})`);
        err.statusCode = 409;
        throw err;
      }

      const now = new Date();
      const updatedPayment = await tx.paymentRequest.update({
        where: { id: payment.id },
        data: {
          status: 'REJECTED',
          rejectionReason: reason,
          reviewedByAdminId: req.admin.id,
          reviewedAt: now,
        },
      });

      if (payment.subscriptionId) {
        await tx.subscription.update({
          where: { id: payment.subscriptionId },
          data: { status: 'REJECTED' },
        });
      }

      await tx.notification.create({
        data: {
          userId: payment.userId,
          titleAr: 'لم يتم تأكيد طلب الاشتراك',
          titleEn: 'Subscription Payment Not Approved',
          messageAr: `تعذر تأكيد إيصال الدفع لباقة ${payment.plan.nameAr}. السبب: ${reason}`,
          messageEn: `We could not verify your payment for ${payment.plan.nameEn}. Reason: ${reason}`,
          type: 'PAYMENT_REJECTED',
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: req.admin.id,
          targetUserId: payment.userId,
          action: 'REJECT_INSTAPAY_PAYMENT',
          reason,
          metadata: { paymentRequestId: payment.id },
        },
      });

      return { payment: updatedPayment };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ==================== CUSTOMERS ====================
router.get('/customers', async (req, res, next) => {
  try {
    const q = String(req.query.search || '').trim();
    const where = q
      ? {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const customers = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        preferredLanguage: true,
        createdAt: true,
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          include: { plan: true },
        },
        _count: { select: { orders: true } },
      },
    });

    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:id', async (req, res, next) => {
  try {
    const customer = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        preferredLanguage: true,
        createdAt: true,
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          include: { plan: true },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          include: { items: { include: { customizations: true } } },
        },
        creditTransactions: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

// ==================== SUBSCRIPTIONS & PASSWORD-VERIFIED CREDIT ADJUSTMENTS ====================
router.get('/subscriptions', async (_req, res, next) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        plan: true,
      },
    });
    res.json({ subscriptions });
  } catch (err) {
    next(err);
  }
});

/**
 * SECURITY REQUIREMENT:
 * Manual credit adjustment requires admin to re-enter their password,
 * executes inside a DB transaction, prevents negative balances, and records an immutable AuditLog.
 */
router.post('/subscriptions/adjust-credits', async (req, res, next) => {
  try {
    const data = adminCreditAdjustmentSchema.parse(req.body);

    const adminRecord = await prisma.admin.findUnique({ where: { id: req.admin.id } });
    if (!adminRecord) {
      return res.status(403).json({ error: 'Admin account not found' });
    }

    const passwordValid = await verifyPassword(data.adminPassword, adminRecord.passwordHash);
    if (!passwordValid) {
      return res.status(403).json({ error: 'Admin password verification failed' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.findUnique({
        where: { id: data.subscriptionId },
        include: { plan: true },
      });

      if (!sub) {
        const err = new Error('Subscription not found');
        err.statusCode = 404;
        throw err;
      }

      const previousBalance = sub.remainingCredits;
      const newBalance = previousBalance + data.adjustmentAmount;

      if (newBalance < 0) {
        const err = new Error(`Adjustment would result in negative credits (current: ${previousBalance})`);
        err.statusCode = 400;
        throw err;
      }

      const updatedSub = await tx.subscription.update({
        where: { id: sub.id },
        data: {
          remainingCredits: newBalance,
          totalCredits: data.adjustmentAmount > 0 ? { increment: data.adjustmentAmount } : sub.totalCredits,
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true } },
          plan: true,
        },
      });

      await tx.creditTransaction.create({
        data: {
          userId: sub.userId,
          subscriptionId: sub.id,
          type: data.adjustmentAmount > 0 ? 'ADMIN_ADD' : 'ADMIN_DEDUCT',
          amount: data.adjustmentAmount,
          balanceBefore: previousBalance,
          balanceAfter: newBalance,
          reason: data.reason,
        },
      });

      const auditLog = await tx.auditLog.create({
        data: {
          adminId: req.admin.id,
          targetUserId: sub.userId,
          action: data.adjustmentAmount > 0 ? 'MANUAL_CREDIT_ADD' : 'MANUAL_CREDIT_DEDUCT',
          previousBalance,
          newBalance,
          adjustmentAmount: data.adjustmentAmount,
          reason: data.reason,
          metadata: { subscriptionId: sub.id },
        },
      });

      await tx.notification.create({
        data: {
          userId: sub.userId,
          titleAr: 'تم تحديث رصيد وجباتك',
          titleEn: 'Meal Credit Balance Updated',
          messageAr: `تم تعديل رصيد وجباتك بمقدار ${data.adjustmentAmount > 0 ? '+' : ''}${data.adjustmentAmount}. الرصيد الحالي: ${newBalance} وجبة. (${data.reason})`,
          messageEn: `Your meal credits were adjusted by ${data.adjustmentAmount > 0 ? '+' : ''}${data.adjustmentAmount}. New balance: ${newBalance}. (${data.reason})`,
          type: 'CREDIT_ADJUSTMENT',
        },
      });

      return { subscription: updatedSub, auditLog };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/subscriptions/:id/extend', async (req, res, next) => {
  try {
    const data = adminExtendSubscriptionSchema.parse(req.body);
    const subId = req.params.id;

    const updated = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.findUnique({ where: { id: subId } });
      if (!sub) {
        const err = new Error('Subscription not found');
        err.statusCode = 404;
        throw err;
      }

      const baseDate = sub.expiresAt && sub.expiresAt > new Date() ? sub.expiresAt : new Date();
      const newExpiresAt = new Date(baseDate.getTime() + data.extraDays * 24 * 60 * 60 * 1000);

      const updatedSub = await tx.subscription.update({
        where: { id: sub.id },
        data: {
          expiresAt: newExpiresAt,
          status: sub.remainingCredits > 0 ? 'ACTIVE' : sub.status,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: req.admin.id,
          targetUserId: sub.userId,
          action: 'EXTEND_SUBSCRIPTION',
          reason: `${data.reason} (+${data.extraDays} days)`,
          metadata: { subscriptionId: sub.id, previousExpiresAt: sub.expiresAt, newExpiresAt },
        },
      });

      return updatedSub;
    });

    res.json({ subscription: updated });
  } catch (err) {
    next(err);
  }
});

// ==================== PRODUCTS MANAGEMENT ====================
router.post('/products/upload-image', uploadProductImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Image file is required' });
  }
  const meta = getStorageMeta(req.file.filename, 'products');
  res.status(201).json({ url: meta.path, provider: meta.provider });
});

router.post('/products', async (req, res, next) => {
  try {
    const data = adminProductSchema.parse(req.body);
    const slug =
      data.slug ||
      `${data.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const product = await prisma.product.create({
      data: {
        slug,
        categoryId: data.categoryId,
        nameAr: data.nameAr,
        nameEn: data.nameEn,
        descriptionAr: data.descriptionAr,
        descriptionEn: data.descriptionEn,
        price: data.price,
        isFeatured: data.isFeatured,
        isAvailable: data.isAvailable,
        images: data.imageUrl
          ? { create: { url: data.imageUrl, altAr: data.nameAr, altEn: data.nameEn, isPrimary: true } }
          : undefined,
        nutrition: { create: data.nutrition },
        standardPortion: { create: data.standardPortion },
      },
      include: { category: true, images: true, nutrition: true, standardPortion: true },
    });

    await prisma.auditLog.create({
      data: {
        adminId: req.admin.id,
        action: 'CREATE_PRODUCT',
        reason: `Created product ${product.nameEn} (${product.price} EGP)`,
        metadata: { productId: product.id },
      },
    });

    invalidateCatalogCache();
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const body = req.body;

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
          ...(body.nameAr !== undefined ? { nameAr: body.nameAr } : {}),
          ...(body.nameEn !== undefined ? { nameEn: body.nameEn } : {}),
          ...(body.descriptionAr !== undefined ? { descriptionAr: body.descriptionAr } : {}),
          ...(body.descriptionEn !== undefined ? { descriptionEn: body.descriptionEn } : {}),
          ...(body.price !== undefined ? { price: Number(body.price) } : {}),
          ...(body.isFeatured !== undefined ? { isFeatured: Boolean(body.isFeatured) } : {}),
          ...(body.isAvailable !== undefined ? { isAvailable: Boolean(body.isAvailable) } : {}),
        },
      });

      if (body.nutrition) {
        await tx.nutritionalInfo.upsert({
          where: { productId: id },
          update: {
            calories: Number(body.nutrition.calories),
            proteinGrams: Number(body.nutrition.proteinGrams),
            netProtein: Number(body.nutrition.netProtein),
            carbsGrams: Number(body.nutrition.carbsGrams),
            fatGrams: Number(body.nutrition.fatGrams),
          },
          create: {
            productId: id,
            calories: Number(body.nutrition.calories),
            proteinGrams: Number(body.nutrition.proteinGrams),
            netProtein: Number(body.nutrition.netProtein),
            carbsGrams: Number(body.nutrition.carbsGrams),
            fatGrams: Number(body.nutrition.fatGrams),
          },
        });
      }

      if (body.standardPortion) {
        await tx.standardPortion.upsert({
          where: { productId: id },
          update: body.standardPortion,
          create: { productId: id, ...body.standardPortion },
        });
      }

      if (body.imageUrl) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.create({
          data: { productId: id, url: body.imageUrl, altAr: updated.nameAr, altEn: updated.nameEn, isPrimary: true },
        });
      }

      return tx.product.findUnique({
        where: { id },
        include: { category: true, images: true, nutrition: true, standardPortion: true },
      });
    });

    invalidateCatalogCache();
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const orderItemsCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItemsCount > 0) {
      // Soft-disable if referenced by historical orders to preserve referential integrity
      const product = await prisma.product.update({
        where: { id },
        data: { isAvailable: false },
      });
      invalidateCatalogCache();
      return res.json({ archived: true, product });
    }

    await prisma.product.delete({ where: { id } });
    invalidateCatalogCache();
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ==================== CUSTOMIZATION PRICING (+100g) ====================
router.patch('/customization-pricing/:id', async (req, res, next) => {
  try {
    const pricePer100g = Number(req.body?.pricePer100g);
    if (!Number.isFinite(pricePer100g) || pricePer100g < 0) {
      return res.status(400).json({ error: 'Valid pricePer100g is required' });
    }
    const updated = await prisma.customizationPricing.update({
      where: { id: req.params.id },
      data: { pricePer100g },
    });
    invalidateCatalogCache();
    res.json({ pricing: updated });
  } catch (err) {
    next(err);
  }
});

// ==================== ORDERS MANAGEMENT ====================
router.get('/orders', async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status) : undefined;
    const where = status && status !== 'ALL' ? { status } : {};

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        items: { include: { customizations: true } },
      },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status } = adminOrderStatusSchema.parse(req.body);
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: { items: { include: { customizations: true } } },
    });

    if (order.userId) {
      await prisma.notification.create({
        data: {
          userId: order.userId,
          titleAr: `تحديث حالة الطلب ${order.orderNumber}`,
          titleEn: `Order ${order.orderNumber} Status Updated`,
          messageAr: `حالة طلبك الآن: ${status}`,
          messageEn: `Your order status is now: ${status}`,
          type: 'ORDER_STATUS',
        },
      });
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// ==================== SUBSCRIPTION PLANS MANAGEMENT ====================
router.get('/plans', async (_req, res, next) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

router.post('/plans', async (req, res, next) => {
  try {
    const data = adminPlanSchema.parse(req.body);
    const slug =
      data.slug ||
      `${data.billingCycle.toLowerCase()}-${data.mealCredits}-meals-${Date.now().toString().slice(-4)}`;
    const pricePerMeal = Number((data.totalPrice / data.mealCredits).toFixed(2));

    const plan = await prisma.subscriptionPlan.create({
      data: { ...data, slug, pricePerMeal },
    });
    invalidateCatalogCache();
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

router.patch('/plans/:id', async (req, res, next) => {
  try {
    const body = req.body;
    const existing = await prisma.subscriptionPlan.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const totalPrice = body.totalPrice !== undefined ? Number(body.totalPrice) : Number(existing.totalPrice);
    const mealCredits = body.mealCredits !== undefined ? Number(body.mealCredits) : existing.mealCredits;
    const pricePerMeal = Number((totalPrice / mealCredits).toFixed(2));

    const plan = await prisma.subscriptionPlan.update({
      where: { id: req.params.id },
      data: {
        ...(body.nameAr !== undefined ? { nameAr: body.nameAr } : {}),
        ...(body.nameEn !== undefined ? { nameEn: body.nameEn } : {}),
        ...(body.subtitleAr !== undefined ? { subtitleAr: body.subtitleAr } : {}),
        ...(body.subtitleEn !== undefined ? { subtitleEn: body.subtitleEn } : {}),
        ...(body.billingCycle !== undefined ? { billingCycle: body.billingCycle } : {}),
        ...(body.durationDays !== undefined ? { durationDays: Number(body.durationDays) } : {}),
        ...(body.isMixedProtein !== undefined ? { isMixedProtein: Boolean(body.isMixedProtein) } : {}),
        ...(Array.isArray(body.benefitsAr) ? { benefitsAr: body.benefitsAr } : {}),
        ...(Array.isArray(body.benefitsEn) ? { benefitsEn: body.benefitsEn } : {}),
        ...(body.isPopular !== undefined ? { isPopular: Boolean(body.isPopular) } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        totalPrice,
        mealCredits,
        pricePerMeal,
      },
    });
    invalidateCatalogCache();
    res.json({ plan });
  } catch (err) {
    next(err);
  }
});

router.delete('/plans/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const [subsCount, payCount] = await Promise.all([
      prisma.subscription.count({ where: { planId: id } }),
      prisma.paymentRequest.count({ where: { planId: id } }),
    ]);
    if (subsCount > 0 || payCount > 0) {
      const plan = await prisma.subscriptionPlan.update({
        where: { id },
        data: { isActive: false },
      });
      invalidateCatalogCache();
      return res.json({ archived: true, plan });
    }
    await prisma.subscriptionPlan.delete({ where: { id } });
    invalidateCatalogCache();
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ==================== IMMUTABLE AUDIT LOGS ====================
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        admin: { select: { id: true, fullName: true, email: true, role: true } },
        targetUser: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
