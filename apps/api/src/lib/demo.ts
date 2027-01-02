import type { AuthUser } from '@testnest/shared';

export const DEMO_SESSION_COOKIE_NAME = 'tn_demo_sid';
export const DEMO_EMAIL_SUFFIX = '@demo.testnest.local';

export type ServerAuthUser = AuthUser & { demoSessionId?: string };

export function isSeededDemoUserEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase().endsWith(DEMO_EMAIL_SUFFIX));
}

export function getViewerDemoSessionId(viewer?: ServerAuthUser): string | undefined {
  if (!viewer?.isDemo) return undefined;
  return viewer.demoSessionId || undefined;
}

export function getDemoVisibilityWhere(viewer?: ServerAuthUser) {
  const demoSessionId = getViewerDemoSessionId(viewer);
  if (demoSessionId) {
    return {
      OR: [{ isDemoContent: false }, { demoSessionId }],
    };
  }
  return { isDemoContent: false };
}

export function getDemoIdeaVisibilityWhere(viewer?: ServerAuthUser) {
  if (viewer?.isDemo) {
    const sid = getViewerDemoSessionId(viewer) || 'demo-shared';
    return {
      OR: [
        { demoSessionId: sid },
        {
          isDemoContent: false,
          founder: { email: { endsWith: DEMO_EMAIL_SUFFIX } },
        },
      ],
    };
  }
  return { isDemoContent: false };
}

export function canViewerAccessIdea(
  idea: { isDemoContent: boolean; demoSessionId: string; founder?: { email?: string | null } },
  viewer?: ServerAuthUser,
): boolean {
  if (idea.isDemoContent) {
    return idea.demoSessionId === getViewerDemoSessionId(viewer);
  }
  if (viewer?.isDemo) {
    return isSeededDemoUserEmail(idea.founder?.email);
  }
  return true;
}

export function getDemoWriteFields(viewer?: ServerAuthUser) {
  if (viewer?.isDemo) {
    return {
      isDemoContent: true,
      demoSessionId: viewer.demoSessionId || 'demo-shared',
    };
  }
  return {
    isDemoContent: false,
    demoSessionId: '',
  };
}
