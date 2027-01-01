import type { AuthUser } from '@testnest/shared';

export const DEMO_SESSION_COOKIE_NAME = 'tn_demo_sid';

export type ServerAuthUser = AuthUser & { demoSessionId?: string };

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
