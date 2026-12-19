import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().min(1).max(80),
  nameAr: z.string().max(80).optional(),
  description: z.string().max(500).optional(),
  image: z.string().url().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1).max(120),
  nameAr: z.string().max(120).optional(),
  description: z.string().max(2000).optional(),
  image: z.string().optional(),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  costPrice: z.string().regex(/^\d+(\.\d{1,2})?$/).default("0"),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  modifierGroupIds: z.array(z.string().uuid()).default([]),
});

export const modifierGroupSchema = z.object({
  name: z.string().min(1).max(80),
  nameAr: z.string().max(80).optional(),
  isRequired: z.boolean().default(false),
  minSelections: z.coerce.number().int().min(0).default(0),
  maxSelections: z.coerce.number().int().min(1).default(1),
});

export const modifierSchema = z.object({
  groupId: z.string().uuid(),
  name: z.string().min(1).max(80),
  nameAr: z.string().max(80).optional(),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/).default("0"),
  isAvailable: z.boolean().default(true),
});
