import { useQuery } from '@tanstack/react-query';
import { LIFE_STAGE_LABELS, PROFESSION_LABELS, SECTOR_LABELS } from '@testnest/shared';
import { Award, BadgeCheck, Flame, MapPin, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import { fetchMyIdeas } from '@/features/ideas/api';
import { DeleteIdeaButton } from '@/features/ideas/DeleteIdeaButton';
import { fetchPublicProfile } from '@/features/users/api';

export function PublicProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const { user } = useAuth();

  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['users', 'public', username],
    queryFn: () => fetchPublicProfile(username),
    enabled: Boolean(username),
  });

  const isOwnProfile = Boolean(user && profile && user.username === profile.username);

  const { data: myIdeasData } = useQuery({
    queryKey: ['ideas', 'mine'],
    queryFn: fetchMyIdeas,
    enabled: isOwnProfile,
  });

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
        {isLoading && (
          <Card>
            <CardContent className="py-10 text-sm text-muted">Loading profile...</CardContent>
          </Card>
        )}

        {isError && (
          <Card>
            <CardHeader>
              <h1 className="font-serif text-2xl">Profile not found</h1>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted">
              <p>No active TestNest user exists with username @{username}.</p>
              <Link to="/" className="font-medium text-accent hover:underline">
                Back to Home
              </Link>
            </CardContent>
          </Card>
        )}

        {profile && (
          <div className="space-y-6">
            <Card>
              <CardContent className="flex flex-col justify-between gap-6 pt-6 sm:flex-row sm:items-start">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-serif text-3xl tracking-tight">
                      {profile.name ?? `@${profile.username}`}
                    </h1>
                    <span className="text-sm text-muted">@{profile.username}</span>
                    {profile.linkedinVerified && (
                      <Badge className="gap-1">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified
                      </Badge>
                    )}
                    <Badge variant="outline">{profile.role}</Badge>
                  </div>

                  {profile.profile?.bio && (
                    <p className="max-w-2xl text-sm leading-relaxed text-ink">
                      {profile.profile.bio}
                    </p>
                  )}

                  {profile.profile && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {profile.profile.city}, {profile.profile.state}
                      </span>
                      <span>{PROFESSION_LABELS[profile.profile.profession]}</span>
                      <span>{LIFE_STAGE_LABELS[profile.profile.lifeStage]}</span>
                      {profile.profile.company && <span>{profile.profile.company}</span>}
                      {profile.profile.college && <span>{profile.profile.college}</span>}
                    </div>
                  )}

                  {profile.profile && profile.profile.interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {profile.profile.interests.map((sector) => (
                        <Badge key={sector} variant="outline">
                          {SECTOR_LABELS[sector]}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 rounded-card border border-border bg-canvas/70 px-4 py-3 text-center">
                  <div>
                    <p className="text-xs text-muted">Reputation</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 text-base font-semibold">
                      <ShieldCheck className="h-4 w-4 text-accent" />
                      {Math.round(profile.reputation)}
                    </p>
                    <p className="text-[11px] text-muted">{profile.reputationTier}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Streak</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 text-base font-semibold">
                      <Flame className="h-4 w-4 text-leaf" />
                      {profile.currentStreak}d
                    </p>
                    <p className="text-[11px] text-muted">Best {profile.longestStreak}d</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Reviews</p>
                    <p className="mt-0.5 text-base font-semibold">{profile.counts.reviews}</p>
                    <p className="text-[11px] text-muted">{profile.counts.followers} followers</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-accent" />
                    Badges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {profile.badges.length === 0 ? (
                    <p className="text-sm text-muted">No badges earned yet.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {profile.badges.map((b) => (
                        <li key={b.code} className="rounded-lg border border-border p-3">
                          <p className="text-sm font-medium">{b.name}</p>
                          <p className="text-xs text-muted">{b.description}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>{isOwnProfile ? 'Posted Ideas' : 'Public Ideas'}</CardTitle>
                    {isOwnProfile && (
                      <Link to="/ideas/new" className="text-xs font-bold text-leaf hover:underline">
                        + Post an idea
                      </Link>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {isOwnProfile ? (
                    (myIdeasData?.items ?? []).length === 0 ? (
                      <p className="text-sm text-muted">
                        You haven&apos;t posted any ideas yet.{' '}
                        <Link to="/ideas/new" className="font-medium text-leaf hover:underline">
                          Post your first idea →
                        </Link>
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {(myIdeasData?.items ?? []).map((idea) => (
                          <li
                            key={idea.id}
                            className="space-y-3 rounded-lg border border-border p-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-1">
                                <Link
                                  to={`/ideas/${idea.id}`}
                                  className="text-sm font-bold text-ink hover:text-leaf hover:underline"
                                >
                                  {idea.title}
                                </Link>
                                <p className="text-xs text-muted">{idea.pitch}</p>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                <Badge variant={idea.status === 'LIVE' ? 'success' : 'outline'}>
                                  {idea.status}
                                </Badge>
                                {idea.visibility === 'PRIVATE' && (
                                  <Badge variant="outline">PRIVATE</Badge>
                                )}
                                <Badge variant="outline">{SECTOR_LABELS[idea.category]}</Badge>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={
                                  idea.status === 'DRAFT'
                                    ? `/ideas/${idea.id}/edit`
                                    : `/ideas/${idea.id}/report`
                                }
                                className="inline-flex h-8 items-center rounded-control border border-border bg-white px-3 text-xs font-medium text-ink hover:bg-petal"
                              >
                                {idea.status === 'DRAFT' ? 'Edit draft' : 'View report'}
                              </Link>
                              {!(
                                user?.isDemo &&
                                (idea.id.startsWith('demo_') || idea.id.startsWith('seed_'))
                              ) && <DeleteIdeaButton ideaId={idea.id} ideaTitle={idea.title} />}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : profile.ideas.length === 0 ? (
                    <p className="text-sm text-muted">No public ideas posted yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {profile.ideas.map((idea) => (
                        <li key={idea.id} className="rounded-lg border border-border p-3">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/ideas/${idea.id}`}
                              className="text-sm font-medium text-ink hover:text-leaf hover:underline"
                            >
                              {idea.title}
                            </Link>
                            <Badge variant="outline">{SECTOR_LABELS[idea.category]}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted">{idea.pitch}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
