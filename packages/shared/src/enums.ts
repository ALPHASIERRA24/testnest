import { z } from 'zod';

export const USER_ROLES = ['FOUNDER', 'TESTER', 'BOTH'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const userRoleSchema = z.enum(USER_ROLES);

export const AUTH_PROVIDERS = ['GOOGLE', 'GITHUB', 'LINKEDIN'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];
export const authProviderSchema = z.enum(AUTH_PROVIDERS);

export const EMAIL_TOKEN_TYPES = ['VERIFY', 'RESET'] as const;
export type EmailTokenType = (typeof EMAIL_TOKEN_TYPES)[number];
export const emailTokenTypeSchema = z.enum(EMAIL_TOKEN_TYPES);

export const AGE_GROUPS = [
  'AGE_18_24',
  'AGE_25_34',
  'AGE_35_44',
  'AGE_45_54',
  'AGE_55_PLUS',
] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const ageGroupSchema = z.enum(AGE_GROUPS);

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  AGE_18_24: '18–24',
  AGE_25_34: '25–34',
  AGE_35_44: '35–44',
  AGE_45_54: '45–54',
  AGE_55_PLUS: '55+',
};

export const PROFESSIONS = [
  'STUDENT',
  'SOFTWARE_IT',
  'BUSINESS_SALES',
  'DESIGN_CREATIVE',
  'HEALTHCARE',
  'EDUCATION',
  'FINANCE',
  'GOVERNMENT',
  'SELF_EMPLOYED',
  'HOMEMAKER',
  'OTHER',
] as const;
export type Profession = (typeof PROFESSIONS)[number];
export const professionSchema = z.enum(PROFESSIONS);

export const PROFESSION_LABELS: Record<Profession, string> = {
  STUDENT: 'Student',
  SOFTWARE_IT: 'Software/IT',
  BUSINESS_SALES: 'Business/Sales',
  DESIGN_CREATIVE: 'Design/Creative',
  HEALTHCARE: 'Healthcare',
  EDUCATION: 'Education',
  FINANCE: 'Finance',
  GOVERNMENT: 'Government',
  SELF_EMPLOYED: 'Self-employed',
  HOMEMAKER: 'Homemaker',
  OTHER: 'Other',
};

export const LIFE_STAGES = [
  'STUDENT',
  'EARLY_CAREER',
  'WORKING_PROFESSIONAL',
  'PARENT',
  'BUSINESS_OWNER',
  'RETIRED',
] as const;
export type LifeStage = (typeof LIFE_STAGES)[number];
export const lifeStageSchema = z.enum(LIFE_STAGES);

export const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
  STUDENT: 'Student',
  EARLY_CAREER: 'Early career',
  WORKING_PROFESSIONAL: 'Working professional',
  PARENT: 'Parent',
  BUSINESS_OWNER: 'Business owner',
  RETIRED: 'Retired',
};

export const SECTORS = [
  'FINTECH',
  'HEALTHTECH',
  'EDTECH',
  'FOOD_BEVERAGE',
  'D2C',
  'SAAS',
  'SOCIAL',
  'ENTERTAINMENT',
  'AGRITECH',
  'LOGISTICS',
  'AI_ML',
  'SUSTAINABILITY',
  'REAL_ESTATE',
  'TRAVEL',
  'FITNESS_WELLNESS',
  'OTHER',
] as const;
export type Sector = (typeof SECTORS)[number];
export const sectorSchema = z.enum(SECTORS);

export const SECTOR_LABELS: Record<Sector, string> = {
  FINTECH: 'Fintech',
  HEALTHTECH: 'Healthtech',
  EDTECH: 'Edtech',
  FOOD_BEVERAGE: 'Food & Beverage',
  D2C: 'D2C',
  SAAS: 'SaaS',
  SOCIAL: 'Social',
  ENTERTAINMENT: 'Entertainment',
  AGRITECH: 'Agritech',
  LOGISTICS: 'Logistics',
  AI_ML: 'AI/ML',
  SUSTAINABILITY: 'Sustainability',
  REAL_ESTATE: 'Real Estate',
  TRAVEL: 'Travel',
  FITNESS_WELLNESS: 'Fitness & Wellness',
  OTHER: 'Other',
};

export const PROBLEM_AREAS = [
  'SAVING_MONEY',
  'HEALTH_FITNESS',
  'CAREER_GROWTH',
  'LEARNING',
  'PRODUCTIVITY',
  'MENTAL_WELLBEING',
  'PARENTING',
  'TRAVEL',
  'SHOPPING',
  'FOOD',
  'HOME_LIVING',
  'SAFETY',
  'ENTERTAINMENT',
  'STARTING_BUSINESS',
] as const;
export type ProblemArea = (typeof PROBLEM_AREAS)[number];
export const problemAreaSchema = z.enum(PROBLEM_AREAS);

export const PROBLEM_AREA_LABELS: Record<ProblemArea, string> = {
  SAVING_MONEY: 'Saving money',
  HEALTH_FITNESS: 'Health & fitness',
  CAREER_GROWTH: 'Career growth',
  LEARNING: 'Learning',
  PRODUCTIVITY: 'Productivity',
  MENTAL_WELLBEING: 'Mental wellbeing',
  PARENTING: 'Parenting',
  TRAVEL: 'Travel',
  SHOPPING: 'Shopping',
  FOOD: 'Food',
  HOME_LIVING: 'Home & living',
  SAFETY: 'Safety',
  ENTERTAINMENT: 'Entertainment',
  STARTING_BUSINESS: 'Starting a business',
};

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

export const MEDIA_TYPES = ['IMAGE', 'VIDEO'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];
export const mediaTypeSchema = z.enum(MEDIA_TYPES);

export const CUSTOM_QUESTION_TYPES = ['TEXT', 'CHOICE'] as const;
export type CustomQuestionType = (typeof CUSTOM_QUESTION_TYPES)[number];
export const customQuestionTypeSchema = z.enum(CUSTOM_QUESTION_TYPES);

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

export const REVIEW_STATUSES = ['VISIBLE', 'HIDDEN'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const reviewStatusSchema = z.enum(REVIEW_STATUSES);

export const TEST_PARTICIPATION_STATUSES = ['ACTIVE', 'COMPLETED', 'DROPPED'] as const;
export type TestParticipationStatus = (typeof TEST_PARTICIPATION_STATUSES)[number];
export const testParticipationStatusSchema = z.enum(TEST_PARTICIPATION_STATUSES);

export const AI_REPORT_STATUSES = ['PENDING', 'RUNNING', 'DONE', 'FAILED'] as const;
export type AiReportStatus = (typeof AI_REPORT_STATUSES)[number];
export const aiReportStatusSchema = z.enum(AI_REPORT_STATUSES);

export const NOTIFICATION_TYPES = [
  'NEW_MATCH',
  'CHECKIN_DUE',
  'COMMENT_REPLY',
  'COMMENT_MENTION',
  'NEW_COMMENT',
  'ITERATION_UPDATE',
  'REVIEW_HELPFUL',
  'BADGE_EARNED',
  'INTRO_REQUEST',
  'INTRO_RESPONSE',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);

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

export const PAYMENT_STATUSES = ['CREATED', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);

export const INVESTOR_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type InvestorStatus = (typeof INVESTOR_STATUSES)[number];
export const investorStatusSchema = z.enum(INVESTOR_STATUSES);

export const INTRO_REQUEST_STATUSES = ['PENDING', 'ACCEPTED', 'DECLINED'] as const;
export type IntroRequestStatus = (typeof INTRO_REQUEST_STATUSES)[number];
export const introRequestStatusSchema = z.enum(INTRO_REQUEST_STATUSES);

export const COMMENT_STATUSES = ['VISIBLE', 'HIDDEN', 'DELETED'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
export const commentStatusSchema = z.enum(COMMENT_STATUSES);

export const CONTENT_TARGET_TYPES = ['IDEA', 'REVIEW', 'COMMENT', 'USER'] as const;
export type ContentTargetType = (typeof CONTENT_TARGET_TYPES)[number];
export const contentTargetTypeSchema = z.enum(CONTENT_TARGET_TYPES);

export const CONTENT_REPORT_STATUSES = ['OPEN', 'RESOLVED'] as const;
export type ContentReportStatus = (typeof CONTENT_REPORT_STATUSES)[number];
export const contentReportStatusSchema = z.enum(CONTENT_REPORT_STATUSES);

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
