import { z } from 'zod';
import {
  disappointmentLevelSchema,
  reactionValueSchema,
  type DisappointmentLevel,
  type IdeaStage,
  type IdeaStatus,
  type IdeaTrack,
  type PrototypeType,
  type Sector,
  type TestParticipationStatus,
} from '../enums.js';

export const CHECKIN_FREQUENCIES = ['DAILY', 'FEW_TIMES_A_WEEK', 'ONCE', 'NOT_AT_ALL'] as const;
export type CheckInFrequency = (typeof CHECKIN_FREQUENCIES)[number];
export const checkInFrequencySchema = z.enum(CHECKIN_FREQUENCIES);

export const CHECKIN_FREQUENCY_LABELS: Record<CheckInFrequency, string> = {
  DAILY: 'Daily',
  FEW_TIMES_A_WEEK: 'A few times a week',
  ONCE: 'Once this week',
  NOT_AT_ALL: 'Did not use it this week',
};

export const CHECKIN_MILESTONE_LABELS: Record<number, string> = {
  1: 'Week 1 check-in (Day 7)',
  2: 'Week 2 check-in (Day 14)',
  3: 'Final check-in',
};

export const submitCheckInSchema = z
  .object({
    usedThisWeek: z.boolean(),
    frequency: checkInFrequencySchema,
    reaction: reactionValueSchema,
    disappointment: disappointmentLevelSchema,
    whatChanged: z
      .string()
      .trim()
      .min(5, 'Share at least 5 characters about what changed for you')
      .max(1000, 'Keep this under 1,000 characters'),
    fixFirst: z
      .string()
      .trim()
      .min(5, 'Share at least 5 characters on what they should fix first')
      .max(1000, 'Keep this under 1,000 characters'),
  })
  .superRefine((data, ctx) => {
    if (!data.usedThisWeek && data.frequency !== 'NOT_AT_ALL') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['frequency'],
        message: 'Select "Did not use it this week" when you did not use the prototype',
      });
    }
    if (data.usedThisWeek && data.frequency === 'NOT_AT_ALL') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['frequency'],
        message: 'Choose how often you used the prototype this week',
      });
    }
  });

export type SubmitCheckInInput = z.infer<typeof submitCheckInSchema>;

export type CheckInState = 'UPCOMING' | 'DUE' | 'COMPLETED';

export interface JoinedCheckInItem {
  id: string;
  number: number;
  dueAt: string;
  completedAt: string | null;
  status: CheckInState;
  usedThisWeek: boolean | null;
  frequency: CheckInFrequency | null;
  disappointment: DisappointmentLevel | null;
  whatChanged: string | null;
  fixFirst: string | null;
}

export interface TestParticipationItem {
  id: string;
  ideaId: string;
  versionNumber: number;
  status: TestParticipationStatus;
  joinedAt: string;
  idea: {
    id: string;
    title: string;
    pitch: string;
    category: Sector;
    stage: IdeaStage;
    track: IdeaTrack;
    durationDays: number;
    prototypeType: PrototypeType | null;
    prototypeUrl: string | null;
    status: IdeaStatus;
    currentVersion: number;
    founder: {
      id: string;
      username: string | null;
      name: string | null;
    };
  };
  checkIns: JoinedCheckInItem[];
}

export interface MyTestsReviewItem {
  id: string;
  ideaId: string;
  ideaTitle: string;
  versionNumber: number;
  disappointment: DisappointmentLevel;
  helpful: boolean | null;
  createdAt: string;
}

export interface MyTestsResponse {
  counts: {
    activeTests: number;
    completedTests: number;
    dueCheckIns: number;
  };
  participations: TestParticipationItem[];
  myReviews: MyTestsReviewItem[];
}
