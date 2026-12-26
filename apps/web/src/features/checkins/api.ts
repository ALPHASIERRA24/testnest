import type {
  JoinedCheckInItem,
  MyTestsResponse,
  SubmitCheckInInput,
  TestParticipationItem,
  TestParticipationStatus,
} from '@testnest/shared';
import { apiFetch } from '@/lib/api';

export function joinPrototypeTest(
  ideaId: string,
): Promise<{ participation: TestParticipationItem; alreadyJoined: boolean }> {
  return apiFetch(`/api/v1/ideas/${encodeURIComponent(ideaId)}/join`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchMyTests(): Promise<MyTestsResponse> {
  return apiFetch<MyTestsResponse>('/api/v1/me/tests');
}

export function submitCheckIn(
  checkInId: string,
  input: SubmitCheckInInput,
): Promise<{ checkIn: JoinedCheckInItem; participationStatus: TestParticipationStatus }> {
  return apiFetch(`/api/v1/checkins/${encodeURIComponent(checkInId)}`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
