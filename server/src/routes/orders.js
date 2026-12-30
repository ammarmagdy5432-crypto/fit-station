import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { createOrderSchema } from '../lib/validation.js';
import { calculateFriesAddon, calculateItemCustomizations, generateOrderNumber } from '../lib/pricing.js';
import { optionalCustomer, requireCustomer } from '../middleware/auth.js';

const router = Router();

/**
 * Create an order — supports BOTH:
 * 1. Guest checkout (no account required, cash on delivery)
 * 2. Authenticated customer checkout (either cash or deducting active subscription meal credits)
 */
router.post('/', optionalCustomer, async (req, res, next) => {
  try {
    const data = createOrderSchema.parse(req.body);

    if (data.useSubscriptionCredits && !req.user) {
      return res.status(401).json({ error: 'Sign in required to use subscription meal credits' });
    }

    const productIds = [...new Set(data.items.map((i) => i.productId))];
    const [products, pricingRows] = await Promise.all([
      prisma.product.findMany({
        where: { id: { in: productIds }, isAvailable: true },
        include: { standardPortion: true },
      }),
      prisma.customizationPricing.findMany({ where: { isActive: true } }),
    ]);

    const productMap = new Map(products.map((p) => [p.id, p]));
    if (productMap.size !== productIds.length) {
      return res.status(400).json({ error: 'One or more selected meals are unavailable' });
    }

    const pricingMap = {};
    for (const row of pricingRows) {
      pricingMap[row.ingredient] = Number(row.pricePer100g);
    }

    const totalMealsRequested = data.items.reduce((sum, item) => sum + item.quantity, 0);

    const createdOrder = await prisma.$transaction(async (tx) => {
      let activeSub = null;
      let creditsToDeduct = 0;

      if (data.useSubscriptionCredits && req.user) {
        const now = new Date();
        activeSub = await tx.subscription.findFirst({
          where: {
            userId: req.user.id,
            status: 'ACTIVE',
            remainingCredits: { gt: 0 },
            expiresAt: { gt: now },
          },
          orderBy: { expiresAt: 'asc' },
        });

        if (!activeSub) {
          const err = new Error('No active subscription with available meal credits');
          err.statusCode = 400;
          throw err;
        }

        if (activeSub.remainingCredits < totalMealsRequested) {
          const err = new Error(
            `Insufficient meal credits. Available: ${activeSub.remainingCredits}, Requested: ${totalMealsRequested}`
          );
          err.statusCode = 400;
          throw err;
        }

        creditsToDeduct = totalMealsRequested;
      }

      let mealSubtotal = 0;
      let customizationTotal = 0;
      const preparedItems = [];

      for (const reqItem of data.items) {
        const product = productMap.get(reqItem.productId);
        const unitPrice = Number(product.price);
        const { customizations, extraCostPerUnit } = calculateItemCustomizations(
          product,
          reqItem.customizations,
          pricingMap
        );
        const isStandaloneFries = Number(product.standardPortion?.friesGrams || 0) > 0;
        const friesAddon = calculateFriesAddon(
          isStandaloneFries ? 'NONE' : reqItem.friesSize,
          reqItem.friesGrams,
          pricingMap
        );
        const friesLabelAr = friesAddon.hasFries
          ? ` + بطاطس إير فراير (${friesAddon.selectedGrams} جم)`
          : '';
        const friesLabelEn = friesAddon.hasFries
          ? ` + Air-Fried Fries (${friesAddon.selectedGrams}g)`
          : '';
        const hasRice = Number(product.standardPortion?.riceGrams || 0) > 0;
        const riceLabelAr = hasRice && reqItem.riceType
          ? reqItem.riceType === 'BASMATI'
            ? ' (أرز بسمتي)'
            : ' (أرز أبيض)'
          : '';
        const riceLabelEn = hasRice && reqItem.riceType
          ? reqItem.riceType === 'BASMATI'
            ? ' (Basmati Rice)'
            : ' (White Rice)'
          : '';
        const totalExtraPerUnit = Number((extraCostPerUnit + friesAddon.totalPrice).toFixed(2));

        const paidWithCredit = Boolean(activeSub && creditsToDeduct > 0);
        const itemMealCost = paidWithCredit ? 0 : unitPrice * reqItem.quantity;
        const itemCustomCost = totalExtraPerUnit * reqItem.quantity;

        mealSubtotal += itemMealCost;
        customizationTotal += itemCustomCost;

        preparedItems.push({
          productId: product.id,
          productNameAr: `${product.nameAr}${riceLabelAr}${friesLabelAr}`,
          productNameEn: `${product.nameEn}${riceLabelEn}${friesLabelEn}`,
          quantity: reqItem.quantity,
          unitPrice,
          paidWithCredit,
          customizationExtraCost: Number(itemCustomCost.toFixed(2)),
          lineTotal: Number((itemMealCost + itemCustomCost).toFixed(2)),
          customizations: {
            create: customizations,
          },
        });
      }

      const totalAmount = Number((mealSubtotal + customizationTotal).toFixed(2));
      const paymentMethod = activeSub
        ? customizationTotal > 0
          ? 'MIXED_CREDITS_AND_CASH'
          : 'SUBSCRIPTION_CREDITS'
        : data.instaPayProofData
        ? 'INSTAPAY'
        : 'CASH_ON_DELIVERY';

      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: req.user?.id || null,
          subscriptionId: activeSub?.id || null,
          isGuestOrder: !req.user,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          deliveryAddress: data.deliveryAddress,
          notes: data.notes || null,
          instaPayReference: data.instaPayReference || null,
          instaPayProofPath: data.instaPayProofData || null,
          status: 'PENDING',
          paymentMethod,
          usedCreditsCount: creditsToDeduct,
          mealSubtotal: Number(mealSubtotal.toFixed(2)),
          customizationTotal: Number(customizationTotal.toFixed(2)),
          totalAmount,
          items: { create: preparedItems },
        },
        include: {
          items: { include: { customizations: true } },
        },
      });

      if (activeSub && creditsToDeduct > 0) {
        const balanceBefore = activeSub.remainingCredits;
        const balanceAfter = balanceBefore - creditsToDeduct;
        if (balanceAfter < 0) {
          const err = new Error('Meal credit balance cannot be negative');
          err.statusCode = 400;
          throw err;
        }

        await tx.subscription.update({
          where: { id: activeSub.id },
          data: {
            usedCredits: { increment: creditsToDeduct },
            remainingCredits: balanceAfter,
          },
        });

        await tx.creditTransaction.create({
          data: {
            userId: req.user.id,
            subscriptionId: activeSub.id,
            orderId: order.id,
            type: 'ORDER_DEDUCTION',
            amount: -creditsToDeduct,
            balanceBefore,
            balanceAfter,
            reason: `Order ${order.orderNumber} (${creditsToDeduct} meal credit${creditsToDeduct > 1 ? 's' : ''})`,
          },
        });
      }

      return order;
    });

    res.status(201).json({ order: createdOrder });
  } catch (err) {
    next(err);
  }
});

router.get('/my', requireCustomer, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { customizations: true } },
      },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber: req.params.orderNumber },
      include: {
        items: { include: { customizations: true } },
      },
    });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
