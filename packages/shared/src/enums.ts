import { z } from 'zod';

export const USER_ROLES = ['FOUNDER', 'TESTER', 'BOTH'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const userRoleSchema = z.enum(USER_ROLES);

export const AGE_GROUPS = ['18-24', '25-34', '35-44', '45-54', '55+'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const ageGroupSchema = z.enum(AGE_GROUPS);

export const PROFESSIONS = [
  'Student',
  'Software/IT',
  'Business/Sales',
  'Design/Creative',
  'Healthcare',
  'Education',
  'Finance',
  'Government',
  'Self-employed',
  'Homemaker',
  'Other',
] as const;
export type Profession = (typeof PROFESSIONS)[number];
export const professionSchema = z.enum(PROFESSIONS);

export const LIFE_STAGES = [
  'Student',
  'Early career',
  'Working professional',
  'Parent',
  'Business owner',
  'Retired',
] as const;
export type LifeStage = (typeof LIFE_STAGES)[number];
export const lifeStageSchema = z.enum(LIFE_STAGES);

export const SECTORS = [
  'Fintech',
  'Healthtech',
  'Edtech',
  'Food & Beverage',
  'D2C',
  'SaaS',
  'Social',
  'Entertainment',
  'Agritech',
  'Logistics',
  'AI/ML',
  'Sustainability',
  'Real Estate',
  'Travel',
  'Fitness & Wellness',
  'Other',
] as const;
export type Sector = (typeof SECTORS)[number];
export const sectorSchema = z.enum(SECTORS);

export const PROBLEM_AREAS = [
  'Saving money',
  'Health & fitness',
  'Career growth',
  'Learning',
  'Productivity',
  'Mental wellbeing',
  'Parenting',
  'Travel',
  'Shopping',
  'Food',
  'Home & living',
  'Safety',
  'Entertainment',
  'Starting a business',
] as const;
export type ProblemArea = (typeof PROBLEM_AREAS)[number];
export const problemAreaSchema = z.enum(PROBLEM_AREAS);

export const IDEA_STAGES = ['JUST_AN_IDEA', 'BUILDING', 'PROTOTYPE_READY', 'LAUNCHED'] as const;
export type IdeaStage = (typeof IDEA_STAGES)[number];
export const ideaStageSchema = z.enum(IDEA_STAGES);

export const IDEA_TRACKS = ['THEORY', 'PROTOTYPE'] as const;
export type IdeaTrack = (typeof IDEA_TRACKS)[number];
export const ideaTrackSchema = z.enum(IDEA_TRACKS);

export const PROTOTYPE_TYPES = ['WEBSITE', 'DESIGN', 'ANDROID', 'IOS', 'VIDEO'] as const;
export type PrototypeType = (typeof PROTOTYPE_TYPES)[number];
export const prototypeTypeSchema = z.enum(PROTOTYPE_TYPES);

export const IDEA_VISIBILITIES = ['PUBLIC', 'PRIVATE'] as const;
export type IdeaVisibility = (typeof IDEA_VISIBILITIES)[number];
export const ideaVisibilitySchema = z.enum(IDEA_VISIBILITIES);

export const IDEA_STATUSES = ['DRAFT', 'LIVE', 'CLOSED', 'HIDDEN'] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];
export const ideaStatusSchema = z.enum(IDEA_STATUSES);

export const PAY_MODES = ['MONTHLY', 'ONE_TIME'] as const;
export type PayMode = (typeof PAY_MODES)[number];
export const payModeSchema = z.enum(PAY_MODES);

export const REACTION_VALUES = ['USE', 'MAYBE', 'PASS'] as const;
export type ReactionValue = (typeof REACTION_VALUES)[number];
export const reactionValueSchema = z.enum(REACTION_VALUES);

export const DISAPPOINTMENT_LEVELS = [
  'VERY_DISAPPOINTED',
  'SOMEWHAT_DISAPPOINTED',
  'NOT_DISAPPOINTED',
] as const;
export type DisappointmentLevel = (typeof DISAPPOINTMENT_LEVELS)[number];
export const disappointmentLevelSchema = z.enum(DISAPPOINTMENT_LEVELS);

export const PAY_BANDS = [
  'NOTHING',
  'FREE_ONLY',
  'INR_1_99',
  'INR_100_499',
  'INR_500_1999',
  'INR_2000_PLUS',
] as const;
export type PayBand = (typeof PAY_BANDS)[number];
export const payBandSchema = z.enum(PAY_BANDS);

export const REPUTATION_TIERS = ['NEW', 'TRUSTED', 'TOP'] as const;
export type ReputationTier = (typeof REPUTATION_TIERS)[number];
export const reputationTierSchema = z.enum(REPUTATION_TIERS);

export const CREDIT_REASONS = [
  'SIGNUP_BONUS',
  'REVIEW',
  'CHECKIN',
  'HELPFUL',
  'POST_THEORY',
  'POST_PROTOTYPE',
  'PURCHASE',
  'REFUND',
] as const;
export type CreditReason = (typeof CREDIT_REASONS)[number];
export const creditReasonSchema = z.enum(CREDIT_REASONS);

export const CONTENT_TARGET_TYPES = ['IDEA', 'REVIEW', 'COMMENT', 'USER'] as const;
export type ContentTargetType = (typeof CONTENT_TARGET_TYPES)[number];
export const contentTargetTypeSchema = z.enum(CONTENT_TARGET_TYPES);

export interface CityOption {
  city: string;
  state: string;
}

export const INDIAN_CITIES: readonly CityOption[] = [
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Gurugram', state: 'Haryana' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Kochi', state: 'Kerala' },
  { city: 'Indore', state: 'Madhya Pradesh' },
  { city: 'Chandigarh', state: 'Chandigarh' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Surat', state: 'Gujarat' },
  { city: 'Nagpur', state: 'Maharashtra' },
  { city: 'Coimbatore', state: 'Tamil Nadu' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { city: 'Bhubaneswar', state: 'Odisha' },
];
