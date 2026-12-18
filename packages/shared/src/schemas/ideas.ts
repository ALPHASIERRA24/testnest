import { z } from 'zod';
import {
  ageGroupSchema,
  customQuestionTypeSchema,
  ideaStageSchema,
  ideaStatusSchema,
  ideaTrackSchema,
  ideaVisibilitySchema,
  lifeStageSchema,
  mediaTypeSchema,
  payModeSchema,
  problemAreaSchema,
  professionSchema,
  prototypeTypeSchema,
  sectorSchema,
} from '../enums.js';

export const PROTOTYPE_BUTTON_LABELS = {
  WEBSITE: 'Open website',
  DESIGN: 'View design',
  ANDROID: 'Get Android app',
  IOS: 'Get iOS beta',
  VIDEO: 'Watch demo',
} as const;

export const IDEA_STAGE_LABELS = {
  JUST_AN_IDEA: 'Just an idea',
  BUILDING: 'Building',
  PROTOTYPE_READY: 'Prototype ready',
  LAUNCHED: 'Launched',
} as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGES_PER_IDEA = 6;
export const MAX_VIDEOS_PER_IDEA = 1;

export const ideaTargetSchema = z.object({
  ageGroups: z.array(ageGroupSchema).default([]),
  professions: z.array(professionSchema).default([]),
  lifeStages: z.array(lifeStageSchema).default([]),
  interests: z.array(sectorSchema).default([]),
  problems: z.array(problemAreaSchema).default([]),
  cities: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export type IdeaTargetInput = z.infer<typeof ideaTargetSchema>;

export const customQuestionInputSchema = z
  .object({
    text: z.string().trim().min(3, 'Question must be at least 3 characters').max(200),
    type: customQuestionTypeSchema,
    options: z.array(z.string().trim().min(1).max(80)).max(5).default([]),
  })
  .superRefine((val, ctx) => {
    if (val.type === 'CHOICE' && val.options.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: 'Choice questions need 2 to 5 options',
      });
    }
  });

export type CustomQuestionInput = z.infer<typeof customQuestionInputSchema>;

export const ideaMediaInputSchema = z.object({
  type: mediaTypeSchema,
  url: z
    .string()
    .url('Media URL must be valid')
    .refine((u) => u.startsWith('https://'), 'Media URL must use https://'),
  publicId: z.string().trim().min(1).max(240),
  order: z.number().int().min(0).max(10),
});

export type IdeaMediaInput = z.infer<typeof ideaMediaInputSchema>;

const httpsUrlSchema = z
  .string()
  .trim()
  .url('Please enter a valid URL')
  .refine((u) => u.startsWith('https://'), 'Prototype URL must start with https://');

export const ideaUpsertSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(80),
    pitch: z.string().trim().min(10, 'One-line pitch must be at least 10 characters').max(140),
    problem: z
      .string()
      .trim()
      .min(20, 'Problem description must be at least 20 characters')
      .max(1000),
    howItWorks: z.string().trim().min(20, 'How it works must be at least 20 characters').max(1500),
    category: sectorSchema,
    stage: ideaStageSchema,
    track: ideaTrackSchema,
    durationDays: z.number().int(),
    prototypeType: prototypeTypeSchema.nullable().optional(),
    prototypeUrl: z.string().trim().nullable().optional(),
    visibility: ideaVisibilitySchema.default('PUBLIC'),
    showToInvestors: z.boolean().default(false),
    payMode: payModeSchema.default('MONTHLY'),
    target: ideaTargetSchema.default({}),
    customQuestions: z
      .array(customQuestionInputSchema)
      .max(3, 'Up to 3 questions allowed')
      .default([]),
    media: z.array(ideaMediaInputSchema).max(7).default([]),
  })
  .superRefine((val, ctx) => {
    if (val.track === 'THEORY') {
      if (val.durationDays !== 7 && val.durationDays !== 14) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['durationDays'],
          message: 'Theory tests run for 7 or 14 days',
        });
      }
    } else {
      if (val.durationDays !== 30 && val.durationDays !== 45 && val.durationDays !== 60) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['durationDays'],
          message: 'Prototype tests run for 30, 45, or 60 days',
        });
      }
      if (!val.prototypeType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['prototypeType'],
          message: 'Select a prototype link type',
        });
      }
      const parsedUrl = httpsUrlSchema.safeParse(val.prototypeUrl ?? '');
      if (!parsedUrl.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['prototypeUrl'],
          message: parsedUrl.error.issues[0]?.message ?? 'Valid https:// prototype URL required',
        });
      }
    }

    if (val.prototypeUrl && val.prototypeUrl.length > 0 && val.track === 'THEORY') {
      const parsedUrl = httpsUrlSchema.safeParse(val.prototypeUrl);
      if (!parsedUrl.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['prototypeUrl'],
          message: parsedUrl.error.issues[0]?.message ?? 'URL must start with https://',
        });
      }
    }

    const imageCount = val.media.filter((m) => m.type === 'IMAGE').length;
    const videoCount = val.media.filter((m) => m.type === 'VIDEO').length;
    if (imageCount > MAX_IMAGES_PER_IDEA) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['media'],
        message: 'Up to 6 images allowed per idea',
      });
    }
    if (videoCount > MAX_VIDEOS_PER_IDEA) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['media'],
        message: 'Up to 1 short video allowed per idea',
      });
    }
  });

export type IdeaUpsertInput = z.infer<typeof ideaUpsertSchema>;

export const signUploadSchema = z
  .object({
    resourceType: z.enum(['image', 'video']),
    fileSizeBytes: z.number().int().positive(),
  })
  .superRefine((val, ctx) => {
    const max = val.resourceType === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if (val.fileSizeBytes > max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fileSizeBytes'],
        message:
          val.resourceType === 'image'
            ? 'Images must be 5 MB or smaller'
            : 'Videos must be 50 MB or smaller',
      });
    }
  });

export type SignUploadInput = z.infer<typeof signUploadSchema>;

export const exploreIdeasQuerySchema = z.object({
  category: sectorSchema.optional(),
  stage: ideaStageSchema.optional(),
  track: ideaTrackSchema.optional(),
  sort: z.enum(['newest', 'trending', 'most_needed']).default('newest'),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type ExploreIdeasQuery = z.infer<typeof exploreIdeasQuerySchema>;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  type: z.enum(['all', 'ideas', 'people']).default('all'),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const ideaSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  pitch: z.string(),
  category: sectorSchema,
  stage: ideaStageSchema,
  track: ideaTrackSchema,
  durationDays: z.number().int(),
  visibility: ideaVisibilitySchema,
  status: ideaStatusSchema,
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  createdAt: z.string(),
  founder: z.object({
    id: z.string(),
    username: z.string().nullable(),
    name: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    linkedinVerified: z.boolean(),
  }),
  coverImageUrl: z.string().nullable(),
  counts: z.object({
    reactions: z.number().int(),
    reviews: z.number().int(),
    comments: z.number().int(),
  }),
});

export type IdeaSummary = z.infer<typeof ideaSummarySchema>;
