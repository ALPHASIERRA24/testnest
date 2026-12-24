import type {
  ContentTargetType,
  CreateCommentInput,
  CreateContentReportInput,
  CreateReviewInput,
  DisappointmentLevel,
  PayBand,
  RateReviewHelpfulInput,
  ReactionValue,
  ReputationTier,
  UpdateCommentInput,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export interface ReactionCounts {
  USE: number;
  MAYBE: number;
  PASS: number;
  total: number;
}

export interface ReviewItem {
  id: string;
  versionNumber: number;
  problemSolved: string;
  payBand: PayBand;
  worry: string;
  disappointment: DisappointmentLevel;
  mainBenefit: string;
  notifyAtLaunch: boolean;
  helpful: boolean | null;
  createdAt: string;
  tester: {
    id: string;
    username: string | null;
    name: string | null;
    avatarUrl: string | null;
    linkedinVerified: boolean;
    reputationTier: ReputationTier;
  };
  answers: Array<{
    questionId: string;
    questionText: string;
    answer: string;
  }>;
}

export interface IdeaFeedbackResponse {
  ideaId: string;
  versionNumber: number;
  reactionCounts: ReactionCounts;
  myReaction: ReactionValue | null;
  prototypeClicked: boolean;
  myReviewId: string | null;
  reviews: ReviewItem[];
}

export interface CommentNode {
  id: string;
  parentId: string | null;
  body: string;
  deleted: boolean;
  editedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string | null;
    name: string | null;
    avatarUrl: string | null;
    linkedinVerified: boolean;
    reputationTier: ReputationTier;
  };
  isFounder: boolean;
  upvotes: number;
  viewerHasUpvoted: boolean;
  canEdit: boolean;
  canDelete: boolean;
  replies?: CommentNode[];
}

export function fetchIdeaFeedback(ideaId: string): Promise<IdeaFeedbackResponse> {
  return apiFetch<IdeaFeedbackResponse>(`/api/v1/ideas/${ideaId}/feedback`);
}

export function submitReaction(
  ideaId: string,
  value: ReactionValue,
): Promise<{ myReaction: ReactionValue; reactionCounts: ReactionCounts }> {
  return apiFetch(`/api/v1/ideas/${ideaId}/reactions`, {
    method: 'POST',
    body: JSON.stringify({ value }),
  });
}

export function markPrototypeClicked(ideaId: string): Promise<{ prototypeClickedAt: string }> {
  return apiFetch(`/api/v1/ideas/${ideaId}/prototype-click`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function submitReview(
  ideaId: string,
  input: CreateReviewInput,
): Promise<{ review: { id: string; ideaId: string; versionNumber: number; createdAt: string } }> {
  return apiFetch(`/api/v1/ideas/${ideaId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function rateReviewHelpful(
  reviewId: string,
  input: RateReviewHelpfulInput,
): Promise<{ review: { id: string; helpful: boolean | null } }> {
  return apiFetch(`/api/v1/reviews/${reviewId}/helpful`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchIdeaComments(
  ideaId: string,
  sort: 'top' | 'new' = 'top',
): Promise<{ comments: CommentNode[] }> {
  return apiFetch(`/api/v1/ideas/${ideaId}/comments?sort=${sort}`);
}

export function postComment(
  ideaId: string,
  input: CreateCommentInput,
): Promise<{ comment: CommentNode }> {
  return apiFetch(`/api/v1/ideas/${ideaId}/comments`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function editComment(
  commentId: string,
  input: UpdateCommentInput,
): Promise<{ comment: { id: string; body: string; editedAt: string } }> {
  return apiFetch(`/api/v1/comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function removeComment(commentId: string): Promise<{ deleted: boolean }> {
  return apiFetch(`/api/v1/comments/${commentId}`, {
    method: 'DELETE',
  });
}

export function toggleCommentVote(
  commentId: string,
  upvote: boolean,
): Promise<{ commentId: string; upvotes: number; viewerHasUpvoted: boolean }> {
  return apiFetch(`/api/v1/comments/${commentId}/vote`, {
    method: upvote ? 'POST' : 'DELETE',
  });
}

export function submitContentReport(
  input: CreateContentReportInput & { targetType: ContentTargetType },
): Promise<{ report: { id: string }; duplicate?: boolean }> {
  return apiFetch('/api/v1/content-reports', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
