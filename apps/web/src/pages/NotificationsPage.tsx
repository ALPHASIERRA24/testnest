import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NotificationItem } from '@testnest/shared';
import { Bell, Check, CheckCheck, Clock, MessageSquare, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchNotifications, markNotificationsRead } from '@/features/launch/api';

function describeNotification(n: NotificationItem): {
  title: string;
  subtitle: string;
  href: string | null;
} {
  const ideaTitle = typeof n.data.ideaTitle === 'string' ? n.data.ideaTitle : 'an idea';
  const ideaId = typeof n.data.ideaId === 'string' ? n.data.ideaId : null;
  const actor = typeof n.data.actorUsername === 'string' ? `@${n.data.actorUsername}` : 'Someone';

  switch (n.type) {
    case 'CHECKIN_DUE': {
      const num = typeof n.data.checkInNumber === 'number' ? n.data.checkInNumber : 1;
      const timing = n.data.timing === 'DAY_BEFORE' ? 'due tomorrow' : 'due today';
      return {
        title: `Prototype Check-in #${num} is ${timing}`,
        subtitle: ideaTitle,
        href:
          typeof n.data.actionUrl === 'string'
            ? n.data.actionUrl
            : ideaId
              ? `/ideas/${ideaId}/checkin/${num}`
              : '/tests',
      };
    }
    case 'NEW_COMMENT':
      return {
        title: `${actor} commented on "${ideaTitle}"`,
        subtitle: 'Join the conversation on your idea page.',
        href: ideaId ? `/ideas/${ideaId}` : null,
      };
    case 'COMMENT_REPLY':
      return {
        title: `${actor} replied to your comment on "${ideaTitle}"`,
        subtitle: 'Tap to read the reply thread.',
        href: ideaId ? `/ideas/${ideaId}` : null,
      };
    case 'COMMENT_MENTION':
      return {
        title: `${actor} mentioned you on "${ideaTitle}"`,
        subtitle: 'You were tagged in the discussion.',
        href: ideaId ? `/ideas/${ideaId}` : null,
      };
    default:
      return {
        title: `Update regarding ${ideaTitle}`,
        subtitle: n.type.replaceAll('_', ' ').toLowerCase(),
        href: ideaId ? `/ideas/${ideaId}` : null,
      };
  }
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
  });

  const handleMarkRead = async (ids?: string[]) => {
    await markNotificationsRead(ids);
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl tracking-tight">Notifications</h1>
            <p className="mt-1 text-sm text-muted">
              Check-in reminders, discussion replies, and mentions in one place.
            </p>
          </div>
          {data && data.unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={() => void handleMarkRead()}>
              <CheckCheck className="h-4 w-4" />
              Mark all read ({data.unreadCount})
            </Button>
          )}
        </div>

        <div className="mt-8 space-y-3">
          {isLoading ? (
            <Card>
              <CardContent className="py-10 text-sm text-muted">
                Loading notifications...
              </CardContent>
            </Card>
          ) : isError || !data ? (
            <Card>
              <CardContent className="py-10 text-sm text-red-700">
                Unable to load notifications right now.
              </CardContent>
            </Card>
          ) : data.notifications.length === 0 ? (
            <Card>
              <CardContent className="space-y-2 py-14 text-center">
                <Bell className="mx-auto h-6 w-6 text-muted" />
                <p className="font-serif text-2xl text-ink">All caught up</p>
                <p className="text-sm text-muted">
                  Prototype check-in reminders and comment replies will show up here.
                </p>
              </CardContent>
            </Card>
          ) : (
            data.notifications.map((n) => {
              const copy = describeNotification(n);
              const isUnread = n.readAt === null;
              return (
                <Card
                  key={n.id}
                  className={isUnread ? 'border-l-2 border-l-accent bg-surface' : 'bg-surface/80'}
                >
                  <CardContent className="flex flex-wrap items-start justify-between gap-3 pt-5">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-canvas text-accent">
                        {n.type === 'CHECKIN_DUE' ? (
                          <Clock className="h-4 w-4" />
                        ) : n.type.includes('COMMENT') ? (
                          <MessageSquare className="h-4 w-4" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-ink">{copy.title}</p>
                          {isUnread && <Badge>New</Badge>}
                        </div>
                        <p className="text-xs text-muted">{copy.subtitle}</p>
                        <p className="text-[11px] text-muted">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {copy.href && (
                        <Link
                          to={copy.href}
                          className="inline-flex h-8 items-center rounded-md border border-border bg-canvas px-3 text-xs font-medium text-ink hover:bg-surface"
                        >
                          Open →
                        </Link>
                      )}
                      {isUnread && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleMarkRead([n.id])}
                        >
                          <Check className="h-3.5 w-3.5" /> Read
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
