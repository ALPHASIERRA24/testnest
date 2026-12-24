import { IDEA_STAGE_LABELS, SECTOR_LABELS, type IdeaSummary } from '@testnest/shared';
import { BadgeCheck, Clock, Lock, MessageSquare, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export function IdeaCard({ idea, matchScore }: { idea: IdeaSummary; matchScore?: number }) {
  return (
    <Link to={`/ideas/${idea.id}`} className="block group">
      <Card className="h-full overflow-hidden transition-colors group-hover:border-accent/50">
        {idea.coverImageUrl && (
          <div className="aspect-[16/9] w-full overflow-hidden border-b border-border bg-canvas">
            <img
              src={idea.coverImageUrl}
              alt={idea.title}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </div>
        )}
        <CardContent className="flex h-full flex-col justify-between gap-4 pt-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {matchScore !== undefined && <Badge variant="success">{matchScore}% match</Badge>}
              <Badge variant="default">{SECTOR_LABELS[idea.category]}</Badge>
              <Badge variant="outline">{IDEA_STAGE_LABELS[idea.stage]}</Badge>
              <Badge variant={idea.track === 'PROTOTYPE' ? 'success' : 'outline'}>
                {idea.track === 'PROTOTYPE' ? 'Prototype' : 'Theory'} · {idea.durationDays}d
              </Badge>
              {idea.visibility === 'PRIVATE' && (
                <Badge variant="warning" className="gap-1">
                  <Lock className="h-3 w-3" /> Private
                </Badge>
              )}
              {idea.status !== 'LIVE' && <Badge variant="warning">{idea.status}</Badge>}
            </div>
            <h3 className="font-serif text-2xl leading-snug tracking-tight text-ink group-hover:text-accent">
              {idea.title}
            </h3>
            <p className="line-clamp-2 text-sm text-muted">{idea.pitch}</p>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              @{idea.founder.username ?? idea.founder.name ?? 'founder'}
              {idea.founder.linkedinVerified && <BadgeCheck className="h-3.5 w-3.5 text-accent" />}
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                {idea.counts.reviews} reviews
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5" />
                {idea.counts.comments}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {idea.durationDays}d
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
