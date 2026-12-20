import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { getOrSetCache } from '../lib/cache.js';

const router = Router();

/**
 * Single fast cached bootstrap endpoint:
 * Returns categories, all available products, customization pricing, and active plans in ONE round-trip (<2ms when cached).
 */
router.get('/bootstrap', async (_req, res, next) => {
  try {
    const data = await getOrSetCache('catalog:bootstrap', async () => {
      const [categories, products, pricing, plans] = await Promise.all([
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            _count: { select: { products: { where: { isAvailable: true } } } },
          },
        }),
        prisma.product.findMany({
          where: { isAvailable: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          include: {
            category: true,
            images: { orderBy: { sortOrder: 'asc' } },
            nutrition: true,
            standardPortion: true,
          },
        }),
        prisma.customizationPricing.findMany({
          where: { isActive: true },
          orderBy: { ingredient: 'asc' },
        }),
        prisma.subscriptionPlan.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        }),
      ]);
      return { categories, products, pricing, plans };
    });

    res.set('Cache-Control', 'no-store');
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await getOrSetCache('catalog:categories', () =>
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: { select: { products: { where: { isAvailable: true } } } },
        },
      })
    );
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { category, featured, search, includeUnavailable } = req.query;

    // Fast cached path for standard public queries
    if (includeUnavailable !== 'true' && !search) {
      const cacheKey = `catalog:products:${category || 'all'}:${featured || 'all'}`;
      const products = await getOrSetCache(cacheKey, () => {
        const where = { isAvailable: true };
        if (category && category !== 'all') where.category = { slug: String(category) };
        if (featured === 'true') where.isFeatured = true;
        return prisma.product.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          include: {
            category: true,
            images: { orderBy: { sortOrder: 'asc' } },
            nutrition: true,
            standardPortion: true,
          },
        });
      });
      return res.json({ products });
    }

    const where = {};
    if (includeUnavailable !== 'true') {
      where.isAvailable = true;
    }
    if (category && category !== 'all') {
      where.category = { slug: String(category) };
    }
    if (featured === 'true') {
      where.isFeatured = true;
    }
    if (search) {
      const q = String(search).trim();
      where.OR = [
        { nameAr: { contains: q, mode: 'insensitive' } },
        { nameEn: { contains: q, mode: 'insensitive' } },
        { descriptionAr: { contains: q, mode: 'insensitive' } },
        { descriptionEn: { contains: q, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        nutrition: true,
        standardPortion: true,
      },
    });

    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        nutrition: true,
        standardPortion: true,
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const customizationPricing = await getOrSetCache('catalog:pricing', () =>
      prisma.customizationPricing.findMany({
        where: { isActive: true },
        orderBy: { ingredient: 'asc' },
      })
    );

    res.json({ product, customizationPricing });
  } catch (err) {
    next(err);
  }
});

router.get('/customization-pricing', async (_req, res, next) => {
  try {
    const pricing = await getOrSetCache('catalog:pricing', () =>
      prisma.customizationPricing.findMany({
        where: { isActive: true },
        orderBy: { ingredient: 'asc' },
      })
    );
    res.json({ pricing });
  } catch (err) {
    next(err);
  }
});

router.get('/offers', async (_req, res, next) => {
  try {
    const offers = await getOrSetCache('catalog:offers', () =>
      prisma.offer.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      })
    );
    res.json({ offers });
  } catch (err) {
    next(err);
  }
});

export default router;
