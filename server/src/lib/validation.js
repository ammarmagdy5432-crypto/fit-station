import { z } from 'zod';

export const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(10).max(20),
  password: z.string().min(8).max(100),
  preferredLanguage: z.enum(['ar', 'en']).optional().default('ar'),
});

export const signinSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const adminSigninSchema = z.object({
  email: z.string().trim().min(1).toLowerCase(),
  password: z.string().min(1),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(10).max(20).optional(),
  preferredLanguage: z.enum(['ar', 'en']).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  newPassword: z.string().min(8).max(100),
});

const customizationInputSchema = z.object({
  ingredient: z.enum(['RICE', 'CHICKEN', 'BEEF', 'VEGETABLES', 'FRIES']),
  selectedGrams: z.number().int().min(0).max(1500),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(10).max(20),
  deliveryAddress: z.string().trim().min(5).max(500),
  notes: z.string().trim().max(500).optional().default(''),
  instaPayReference: z.string().trim().max(120).optional().default(''),
  instaPayProofData: z.string().max(1500000).optional().default(''),
  useSubscriptionCredits: z.boolean().optional().default(false),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
        friesSize: z.enum(['NONE', 'STANDARD', 'SMALL', 'LARGE']).optional().default('NONE'),
        friesGrams: z.number().int().min(50).max(1500).optional(),
        riceType: z.enum(['WHITE', 'BASMATI']).optional(),
        customizations: z.array(customizationInputSchema).optional().default([]),
      })
    )
    .min(1),
});

export const submitInstaPaySchema = z.object({
  planId: z.string().min(1),
  customerPhone: z.string().trim().min(10).max(20),
  paymentReference: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

export const adminCreditAdjustmentSchema = z.object({
  subscriptionId: z.string().min(1),
  adjustmentAmount: z.number().int().refine((v) => v !== 0, 'Adjustment cannot be zero'),
  reason: z.string().trim().min(3).max(300),
  adminPassword: z.string().min(1, 'Admin password is required for credit modifications'),
});

export const adminExtendSubscriptionSchema = z.object({
  extraDays: z.number().int().min(1).max(365),
  reason: z.string().trim().min(3).max(300),
});

export const adminProductSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  categoryId: z.string().min(1),
  nameAr: z.string().trim().min(2).max(140),
  nameEn: z.string().trim().min(2).max(140),
  descriptionAr: z.string().trim().min(2).max(600),
  descriptionEn: z.string().trim().min(2).max(600),
  price: z.number().positive(),
  isFeatured: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  imageUrl: z.string().trim().min(1).optional(),
  nutrition: z.object({
    calories: z.number().int().min(0),
    proteinGrams: z.number().min(0),
    netProtein: z.number().min(0),
    carbsGrams: z.number().min(0),
    fatGrams: z.number().min(0),
  }),
  standardPortion: z.object({
    riceGrams: z.number().int().min(0).default(0),
    chickenGrams: z.number().int().min(0).default(0),
    beefGrams: z.number().int().min(0).default(0),
    vegetablesGrams: z.number().int().min(0).default(0),
    pastaGrams: z.number().int().min(0).default(0),
    friesGrams: z.number().int().min(0).default(0),
    summaryAr: z.string().trim().min(2).max(200),
    summaryEn: z.string().trim().min(2).max(200),
  }),
});

export const adminPlanSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  billingCycle: z.enum(['WEEKLY', 'MONTHLY']),
  nameAr: z.string().trim().min(2).max(140),
  nameEn: z.string().trim().min(2).max(140),
  subtitleAr: z.string().trim().min(2).max(250),
  subtitleEn: z.string().trim().min(2).max(250),
  mealCredits: z.number().int().min(1).max(200),
  durationDays: z.number().int().min(1).max(365).default(30),
  totalPrice: z.number().positive(),
  isMixedProtein: z.boolean().optional().default(false),
  benefitsAr: z.array(z.string()).optional().default([]),
  benefitsEn: z.array(z.string()).optional().default([]),
  isPopular: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const adminOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
});
