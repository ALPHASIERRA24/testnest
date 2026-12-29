import type {
  AgeGroup,
  CustomQuestionType,
  ExploreIdeasQuery,
  IdeaMediaInput,
  IdeaStage,
  IdeaStatus,
  IdeaSummary,
  IdeaTrack,
  IdeaUpsertInput,
  IdeaVisibility,
  LifeStage,
  MediaType,
  PayMode,
  ProblemArea,
  Profession,
  PrototypeType,
  ReputationTier,
  Sector,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export interface IdeaDetail {
  id: string;
  founderId: string;
  title: string;
  pitch: string;
  problem: string;
  howItWorks: string;
  category: Sector;
  stage: IdeaStage;
  track: IdeaTrack;
  durationDays: number;
  prototypeType: PrototypeType | null;
  prototypeUrl: string | null;
  visibility: IdeaVisibility;
  status: IdeaStatus;
  showToInvestors: boolean;
  payMode: PayMode;
  startsAt: string | null;
  endsAt: string | null;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  founder: {
    id: string;
    username: string | null;
    name: string | null;
    avatarUrl: string | null;
    linkedinVerified: boolean;
  };
  target: {
    ageGroups: AgeGroup[];
    professions: Profession[];
    lifeStages: LifeStage[];
    interests: Sector[];
    problems: ProblemArea[];
    cities: string[];
  };
  media: Array<{
    id: string;
    type: MediaType;
    url: string;
    publicId: string;
    order: number;
  }>;
  customQuestions: Array<{
    id: string;
    order: number;
    text: string;
    type: CustomQuestionType;
    options: string[];
  }>;
  counts: {
    reactions: number;
    reviews: number;
    comments: number;
  };
}

export type IdeaDetailResponse =
  | {
      locked: true;
      matchScore: number | null;
      preview: {
        id: string;
        title: string;
        category: Sector;
        stage: IdeaStage;
        track: IdeaTrack;
        durationDays: number;
        visibility: IdeaVisibility;
        status: IdeaStatus;
        founder: {
          id: string;
          username: string | null;
          name: string | null;
          avatarUrl: string | null;
          linkedinVerified: boolean;
        };
      };
    }
  | {
      locked: false;
      matchScore: number | null;
      idea: IdeaDetail;
    };

export interface MatchedFeedIdea extends IdeaSummary {
  matchScore: number;
}

export interface MatchedFeedResponse {
  threshold: number;
  matched: MatchedFeedIdea[];
  fallback: IdeaSummary[];
}

export interface IdeaViewerItem {
  user: {
    id: string;
    username: string | null;
    name: string | null;
    avatarUrl: string | null;
    linkedinVerified: boolean;
    reputationTier: ReputationTier;
  };
  viewedAt: string;
  acceptedTermsAt: string | null;
}

export interface ExploreResponse {
  items: IdeaSummary[];
  nextCursor: string | null;
}

export interface SearchResponse {
  ideas: Array<{
    id: string;
    title: string;
    pitch: string;
    category: Sector;
    stage: IdeaStage;
    track: IdeaTrack;
    status: IdeaStatus;
    founderUsername: string | null;
    founderName: string | null;
    rank: number;
  }>;
  people: Array<{
    id: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    role: string;
    linkedinVerified: boolean;
    reputationTier: string;
    rank: number;
  }>;
}

export async function fetchExploreIdeas(
  params: Partial<ExploreIdeasQuery>,
): Promise<ExploreResponse> {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.stage) qs.set('stage', params.stage);
  if (params.track) qs.set('track', params.track);
  if (params.sort) qs.set('sort', params.sort);
  if (params.cursor) qs.set('cursor', params.cursor);
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiFetch<ExploreResponse>(`/api/v1/ideas${query ? `?${query}` : ''}`);
}

export async function fetchMatchedFeed(): Promise<MatchedFeedResponse> {
  return apiFetch<MatchedFeedResponse>('/api/v1/feed/matched');
}

export async function fetchMyIdeas(): Promise<{ items: IdeaSummary[] }> {
  return apiFetch<{ items: IdeaSummary[] }>('/api/v1/ideas/mine');
}

export async function fetchIdeaDetail(id: string): Promise<IdeaDetailResponse> {
  return apiFetch<IdeaDetailResponse>(`/api/v1/ideas/${encodeURIComponent(id)}`);
}

export async function acceptConfidentialityTerms(id: string): Promise<{ accepted: boolean }> {
  return apiFetch<{ accepted: boolean }>(`/api/v1/ideas/${encodeURIComponent(id)}/accept-terms`, {
    method: 'POST',
  });
}

export async function fetchIdeaViewers(id: string): Promise<{ viewers: IdeaViewerItem[] }> {
  return apiFetch<{ viewers: IdeaViewerItem[] }>(`/api/v1/ideas/${encodeURIComponent(id)}/viewers`);
}

export async function createIdea(input: IdeaUpsertInput): Promise<IdeaDetail> {
  const data = await apiFetch<{ idea: IdeaDetail }>('/api/v1/ideas', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.idea;
}

export async function updateIdea(id: string, input: IdeaUpsertInput): Promise<IdeaDetail> {
  const data = await apiFetch<{ idea: IdeaDetail }>(`/api/v1/ideas/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.idea;
}

export async function publishIdea(id: string): Promise<IdeaDetail> {
  const data = await apiFetch<{ idea: IdeaDetail }>(
    `/api/v1/ideas/${encodeURIComponent(id)}/publish`,
    { method: 'POST' },
  );
  return data.idea;
}

export async function closeIdea(id: string): Promise<IdeaDetail> {
  const data = await apiFetch<{ idea: IdeaDetail }>(
    `/api/v1/ideas/${encodeURIComponent(id)}/close`,
    { method: 'POST' },
  );
  return data.idea;
}

export async function deleteIdea(id: string): Promise<{ deletedId: string }> {
  return apiFetch<{ deletedId: string }>(`/api/v1/ideas/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchUploadStatus(): Promise<{ configured: boolean }> {
  return apiFetch<{ configured: boolean }>('/api/v1/uploads/status');
}

export async function uploadMediaFile(
  file: File,
  resourceType: 'image' | 'video',
  order: number,
): Promise<IdeaMediaInput> {
  const signed = await apiFetch<{
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
    uploadUrl: string;
  }>('/api/v1/uploads/sign', {
    method: 'POST',
    body: JSON.stringify({ resourceType, fileSizeBytes: file.size }),
  });

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('folder', signed.folder);
  formData.append('signature', signed.signature);

  const res = await fetch(signed.uploadUrl, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw new Error('Cloudinary upload failed. Please check your Cloudinary API key & secret.');
  }

  const uploaded = (await res.json()) as { secure_url: string; public_id: string };
  return {
    type: resourceType === 'image' ? 'IMAGE' : 'VIDEO',
    url: uploaded.secure_url,
    publicId: uploaded.public_id,
    order,
  };
}

export async function searchPlatform(
  q: string,
  type: 'all' | 'ideas' | 'people' = 'all',
): Promise<SearchResponse> {
  const qs = new URLSearchParams({ q, type });
  return apiFetch<SearchResponse>(`/api/v1/search?${qs.toString()}`);
}
