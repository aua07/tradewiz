import { z } from 'zod';

// Base schemas
export const BaseResponse = z.object({
  success: z.boolean(),
  timestamp: z.number(),
  message: z.string().optional()
});

// Analysis related schemas
export const AnalysisConfig = z.object({
  type: z.enum(['price-filter', 'partner-country', 'hybrid']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  commodities: z.array(z.string()),
  partners: z.array(z.string()),
  threshold: z.number().min(0).max(1),
  options: z.object({
    includeEstimates: z.boolean().optional(),
    confidenceLevel: z.number().min(0).max(1).optional(),
    useHistoricalData: z.boolean().optional()
  }).optional()
});

export const TradeData = z.object({
  period: z.string(),
  reporter: z.string(),
  partner: z.string(),
  commodity: z.string(),
  value: z.number(),
  quantity: z.number().optional(),
  unit: z.string().optional()
});

// User and auth schemas
export const UserProfile = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string().min(1),
  organization: z.string().optional(),
  preferences: z.object({
    notifications: z.boolean(),
    theme: z.enum(['light', 'dark', 'system']),
    language: z.string().default('en')
  }).optional()
});

export const ApiKey = z.object({
  key: z.string().min(32),
  name: z.string().min(1),
  createdAt: z.number(),
  expiresAt: z.number().optional(),
  permissions: z.array(z.string())
});

// Cache related schemas
export const CacheEntry = z.object({
  key: z.string(),
  value: z.unknown(),
  timestamp: z.number(),
  ttl: z.number().optional()
});

// Error schemas
export const ErrorResponse = z.object({
  code: z.number(),
  message: z.string(),
  details: z.unknown().optional()
});

// Validation functions
export const validateAnalysisConfig = (data: unknown) => {
  return AnalysisConfig.parse(data);
};

export const validateTradeData = (data: unknown) => {
  return TradeData.parse(data);
};

export const validateUserProfile = (data: unknown) => {
  return UserProfile.parse(data);
};

export const validateApiKey = (data: unknown) => {
  return ApiKey.parse(data);
};