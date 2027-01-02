import { Router } from 'express';
import type { SearchQuery } from '@testnest/shared';
import { searchQuerySchema } from '@testnest/shared';
import type { ServerAuthUser } from '../../lib/demo.js';
import { getViewerDemoSessionId } from '../../lib/demo.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

function buildPrefixTsQuery(raw: string): string | null {
  const words = raw
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9_]/g, ''))
    .filter(Boolean);

  if (words.length === 0) return null;
  return words.map((w) => `${w}:*`).join(' & ');
}

export async function runSearch(query: SearchQuery, viewer?: ServerAuthUser) {
  const prefixQuery = buildPrefixTsQuery(query.q);
  const demoSessionId = getViewerDemoSessionId(viewer) ?? null;
  const isDemoViewer = Boolean(viewer?.isDemo);
  const wantIdeas = query.type === 'all' || query.type === 'ideas';
  const wantPeople = query.type === 'all' || query.type === 'people';

  const ideas = wantIdeas
    ? await prisma.$queryRaw<
        Array<{
          id: string;
          title: string;
          pitch: string;
          category: string;
          stage: string;
          track: string;
          status: string;
          founderUsername: string | null;
          founderName: string | null;
          rank: number;
        }>
      >`
        SELECT
          i.id,
          i.title,
          i.pitch,
          i.category::text AS category,
          i.stage::text AS stage,
          i.track::text AS track,
          i.status::text AS status,
          u.username AS "founderUsername",
          u.name AS "founderName",
          ts_rank(
            i."searchVector",
            CASE
              WHEN ${prefixQuery !== null} THEN to_tsquery('english', ${prefixQuery ?? ''})
              ELSE plainto_tsquery('english', ${query.q})
            END
          ) AS rank
        FROM "Idea" i
        JOIN "User" u ON u.id = i."founderId"
        WHERE i.visibility = 'PUBLIC'
          AND i.status IN ('LIVE', 'CLOSED')
          AND (
            (${isDemoViewer} = false AND i."isDemoContent" = false)
            OR (
              ${isDemoViewer} = true
              AND (
                (${demoSessionId}::text IS NOT NULL AND i."demoSessionId" = ${demoSessionId}::text)
                OR (i."isDemoContent" = false AND u.email LIKE '%@demo.testnest.local')
              )
            )
          )
          AND u."deletedAt" IS NULL
          AND u."isBanned" = false
          AND i."searchVector" @@ (
            CASE
              WHEN ${prefixQuery !== null} THEN to_tsquery('english', ${prefixQuery ?? ''})
              ELSE plainto_tsquery('english', ${query.q})
            END
          )
        ORDER BY rank DESC, i."createdAt" DESC
        LIMIT ${query.limit}
      `
    : [];

  const people = wantPeople
    ? await prisma.$queryRaw<
        Array<{
          id: string;
          username: string;
          name: string | null;
          avatarUrl: string | null;
          role: string;
          linkedinVerified: boolean;
          reputationTier: string;
          rank: number;
        }>
      >`
        SELECT
          u.id,
          u.username,
          u.name,
          u."avatarUrl",
          u.role::text AS role,
          u."linkedinVerified",
          u."reputationTier"::text AS "reputationTier",
          ts_rank(
            u."searchVector",
            CASE
              WHEN ${prefixQuery !== null} THEN to_tsquery('simple', ${prefixQuery ?? ''})
              ELSE plainto_tsquery('simple', ${query.q})
            END
          ) AS rank
        FROM "User" u
        WHERE u."deletedAt" IS NULL
          AND u."isBanned" = false
          AND u."onboardingCompleted" = true
          AND u.username IS NOT NULL
          AND (${isDemoViewer} = false OR u.email LIKE '%@demo.testnest.local')
          AND u."searchVector" @@ (
            CASE
              WHEN ${prefixQuery !== null} THEN to_tsquery('simple', ${prefixQuery ?? ''})
              ELSE plainto_tsquery('simple', ${query.q})
            END
          )
        ORDER BY rank DESC, u.reputation DESC
        LIMIT ${query.limit}
      `
    : [];

  return { ideas, people };
}

export const searchRouter = Router();

searchRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(
        new AppError(400, 'VALIDATION_ERROR', 'Search query is required', parsed.error.flatten()),
      );
      return;
    }
    const results = await runSearch(parsed.data, req.authUser);
    res.status(200).json(results);
  } catch (err) {
    next(err);
  }
});
