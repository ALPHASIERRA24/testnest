import { z } from 'zod';
import { reputationTierSchema, userRoleSchema } from '../enums.js';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({
      message: 'You must confirm you are 18+ and agree to the Terms & Privacy Notice',
    }),
  }),
});

export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'Verification token is required'),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const demoLoginSchema = z.object({
  as: z.enum(['founder', 'tester']),
});

export type DemoLoginInput = z.infer<typeof demoLoginSchema>;

export const authUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  emailVerified: z.boolean(),
  username: z.string().nullable(),
  name: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  role: userRoleSchema,
  onboardingCompleted: z.boolean(),
  isAdmin: z.boolean(),
  isDemo: z.boolean().default(false),
  linkedinVerified: z.boolean(),
  reputation: z.number(),
  reputationTier: reputationTierSchema,
  currentStreak: z.number().int(),
  longestStreak: z.number().int(),
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const authProvidersSchema = z.object({
  google: z.boolean(),
  github: z.boolean(),
  linkedin: z.boolean(),
  demoMode: z.boolean().default(false),
});

export type AuthProviders = z.infer<typeof authProvidersSchema>;
