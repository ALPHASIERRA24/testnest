import { z } from 'zod';
import {
  ageGroupSchema,
  lifeStageSchema,
  problemAreaSchema,
  professionSchema,
  reputationTierSchema,
  sectorSchema,
  userRoleSchema,
} from '../enums.js';

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .regex(/^[a-z0-9_]+$/, 'Use only lowercase letters, numbers, and underscores');

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Please enter a valid URL starting with https://' },
  )
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

const optionalText = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined));

export const notificationPrefsSchema = z.object({
  emailMatches: z.boolean().default(true),
  emailCheckins: z.boolean().default(true),
  emailReplies: z.boolean().default(true),
  emailDigest: z.enum(['DAILY', 'WEEKLY', 'NONE']).default('WEEKLY'),
});

export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>;

export const profileFieldsSchema = z.object({
  ageGroup: ageGroupSchema,
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  profession: professionSchema,
  lifeStage: lifeStageSchema,
  interests: z
    .array(sectorSchema)
    .min(1, 'Pick at least 1 interest')
    .max(8, 'Pick up to 8 interests'),
  problems: z
    .array(problemAreaSchema)
    .min(1, 'Pick at least 1 problem area')
    .max(6, 'Pick up to 6 problem areas'),
  bio: optionalText(300),
  college: optionalText(120),
  company: optionalText(120),
  linkedinUrl: optionalUrlSchema,
});

export const onboardingSchema = profileFieldsSchema.extend({
  role: userRoleSchema,
  username: usernameSchema,
  emailNotifications: z.boolean().default(true),
  consentAccepted: z.boolean().optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const updateProfileSchema = profileFieldsSchema.extend({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  role: userRoleSchema,
  username: usernameSchema,
  notificationPrefs: notificationPrefsSchema.optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const profileDataSchema = z.object({
  ageGroup: ageGroupSchema,
  city: z.string(),
  state: z.string(),
  profession: professionSchema,
  lifeStage: lifeStageSchema,
  interests: z.array(sectorSchema),
  problems: z.array(problemAreaSchema),
  bio: z.string().nullable(),
  college: z.string().nullable(),
  company: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
});

export type ProfileData = z.infer<typeof profileDataSchema>;

export const publicProfileSchema = z.object({
  id: z.string(),
  username: z.string(),
  name: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  role: userRoleSchema,
  linkedinVerified: z.boolean(),
  reputation: z.number(),
  reputationTier: reputationTierSchema,
  currentStreak: z.number().int(),
  longestStreak: z.number().int(),
  createdAt: z.string(),
  profile: profileDataSchema.nullable(),
  badges: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
      description: z.string(),
      awardedAt: z.string(),
    }),
  ),
  ideas: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      pitch: z.string(),
      category: sectorSchema,
      track: z.enum(['THEORY', 'PROTOTYPE']),
      status: z.enum(['DRAFT', 'LIVE', 'CLOSED', 'HIDDEN']),
      createdAt: z.string(),
    }),
  ),
  counts: z.object({
    followers: z.number().int(),
    following: z.number().int(),
    reviews: z.number().int(),
  }),
  isFollowing: z.boolean(),
});

export type PublicProfile = z.infer<typeof publicProfileSchema>;
