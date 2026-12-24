import { z } from 'zod';
import {
  contentTargetTypeSchema,
  disappointmentLevelSchema,
  payBandSchema,
  reactionValueSchema,
  type DisappointmentLevel,
  type PayBand,
  type ReactionValue,
} from '../enums.js';

export const MIN_REVIEW_DURATION_SECONDS = 45;
export const MIN_PROBLEM_SOLVED_LENGTH = 40;
export const MIN_WORRY_LENGTH = 30;
export const COMMENT_EDIT_WINDOW_MINUTES = 15;
export const MAX_REVIEWS_PER_DAY = 30;
export const MAX_COMMENTS_PER_HOUR = 20;

export const REACTION_LABELS: Record<ReactionValue, string> = {
  USE: 'Would use',
  MAYBE: 'Maybe',
  PASS: 'Pass',
};

export const DISAPPOINTMENT_LABELS: Record<DisappointmentLevel, string> = {
  VERY_DISAPPOINTED: 'Very disappointed',
  SOMEWHAT_DISAPPOINTED: 'Somewhat disappointed',
  NOT_DISAPPOINTED: 'Not disappointed',
};

export const PAY_BAND_LABELS: Record<PayBand, string> = {
  NOTHING: 'Nothing',
  FREE_ONLY: 'Free only',
  INR_1_99: '₹1–99',
  INR_100_499: '₹100–499',
  INR_500_1999: '₹500–1,999',
  INR_2000_PLUS: '₹2,000+',
};

export const reactionInputSchema = z.object({
  value: reactionValueSchema,
});

export type ReactionInput = z.infer<typeof reactionInputSchema>;

export const customAnswerInputSchema = z.object({
  questionId: z.string().min(1),
  answer: z.string().trim().min(1, 'Answer is required').max(1000),
});

export type CustomAnswerInput = z.infer<typeof customAnswerInputSchema>;

export const createReviewSchema = z.object({
  problemSolved: z
    .string()
    .trim()
    .min(MIN_PROBLEM_SOLVED_LENGTH, `Please write at least ${MIN_PROBLEM_SOLVED_LENGTH} characters`)
    .max(2000),
  payBand: payBandSchema,
  worry: z
    .string()
    .trim()
    .min(MIN_WORRY_LENGTH, `Please write at least ${MIN_WORRY_LENGTH} characters`)
    .max(2000),
  disappointment: disappointmentLevelSchema,
  mainBenefit: z.string().trim().min(5, 'Please share a short line on the main benefit').max(300),
  notifyAtLaunch: z.boolean().default(false),
  durationSeconds: z.number().int().min(0).max(86400),
  answers: z.array(customAnswerInputSchema).max(5).default([]),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const rateReviewHelpfulSchema = z.object({
  helpful: z.boolean().nullable(),
  flagReason: z.string().trim().min(3).max(300).optional(),
});

export type RateReviewHelpfulInput = z.infer<typeof rateReviewHelpfulSchema>;

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(1000, 'Comment must be at most 1,000 characters'),
  parentId: z.string().min(1).optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const updateCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(1000, 'Comment must be at most 1,000 characters'),
});

export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;

export const commentsQuerySchema = z.object({
  sort: z.enum(['top', 'new']).default('top'),
});

export type CommentsQuery = z.infer<typeof commentsQuerySchema>;

export const createContentReportSchema = z.object({
  targetType: contentTargetTypeSchema,
  targetId: z.string().min(1),
  reason: z.string().trim().min(5, 'Please share a brief reason (at least 5 characters)').max(500),
});

export type CreateContentReportInput = z.infer<typeof createContentReportSchema>;
