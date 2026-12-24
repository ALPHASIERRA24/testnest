import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowBigUp, BadgeCheck, Flag, MessageSquare, Pencil, Reply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/useAuth';
import {
  editComment,
  fetchIdeaComments,
  postComment,
  removeComment,
  submitContentReport,
  toggleCommentVote,
  type CommentNode,
} from '@/features/feedback/api';
import { ApiClientError } from '@/lib/api';

interface CommentsSectionProps {
  ideaId: string;
}

export function CommentsSection({ ideaId }: CommentsSectionProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [newBody, setNewBody] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['ideas', 'comments', ideaId, sort],
    queryFn: () => fetchIdeaComments(ideaId, sort),
    enabled: Boolean(ideaId),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['ideas', 'comments', ideaId] });
  };

  const handleCreate = async (e: React.FormEvent, parentId?: string) => {
    e.preventDefault();
    const text = (parentId ? replyBody : newBody).trim();
    if (!text) return;
    setErrorMsg(null);
    setNotice(null);
    setBusy(true);
    try {
      await postComment(ideaId, { body: text, ...(parentId ? { parentId } : {}) });
      if (parentId) {
        setReplyBody('');
        setReplyToId(null);
      } else {
        setNewBody('');
      }
      await invalidate();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to post comment.');
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (commentId: string) => {
    if (!editBody.trim()) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await editComment(commentId, { body: editBody.trim() });
      setEditingId(null);
      setEditBody('');
      await invalidate();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to update comment.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await removeComment(commentId);
      await invalidate();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to delete comment.');
    } finally {
      setBusy(false);
    }
  };

  const handleVote = async (c: CommentNode) => {
    if (!user) return;
    setErrorMsg(null);
    try {
      await toggleCommentVote(c.id, !c.viewerHasUpvoted);
      await invalidate();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to update vote.');
    }
  };

  const handleReport = async (commentId: string) => {
    if (reportReason.trim().length < 5) {
      setErrorMsg('Please provide at least 5 characters explaining why you are reporting this.');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      await submitContentReport({
        targetType: 'COMMENT',
        targetId: commentId,
        reason: reportReason.trim(),
      });
      setReportingId(null);
      setReportReason('');
      setNotice('Comment reported for moderator review.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to submit report.');
    } finally {
      setBusy(false);
    }
  };

  const renderNode = (c: CommentNode, isReply = false) => (
    <div
      key={c.id}
      className={
        isReply
          ? 'ml-6 mt-3 border-l-2 border-border pl-4'
          : 'rounded-lg border border-border bg-surface p-4'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-2">
          {c.author.username ? (
            <Link
              to={`/u/${c.author.username}`}
              className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent"
            >
              {c.author.name ?? `@${c.author.username}`}
              {c.author.linkedinVerified && <BadgeCheck className="h-3.5 w-3.5 text-accent" />}
            </Link>
          ) : (
            <span className="font-medium text-ink">{c.author.name ?? 'Member'}</span>
          )}
          {c.isFounder && <Badge variant="default">Founder</Badge>}
          <span>{new Date(c.createdAt).toLocaleString()}</span>
          {c.editedAt && <span className="italic">(edited)</span>}
        </div>
      </div>

      {editingId === c.id ? (
        <div className="mt-2 space-y-2">
          <textarea
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            rows={2}
            maxLength={1000}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void handleEditSave(c.id)} disabled={busy}>
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingId(null);
                setEditBody('');
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-line text-sm text-ink">{c.body}</p>
      )}

      {!c.deleted && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
          <button
            type="button"
            disabled={!user}
            onClick={() => void handleVote(c)}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
              c.viewerHasUpvoted
                ? 'bg-accent/10 text-accent'
                : 'hover:bg-canvas hover:text-ink disabled:opacity-50'
            }`}
          >
            <ArrowBigUp className="h-4 w-4" />
            {c.upvotes}
          </button>

          {!isReply && user && (
            <button
              type="button"
              onClick={() => {
                setReplyToId(replyToId === c.id ? null : c.id);
                setReplyBody('');
              }}
              className="inline-flex items-center gap-1 hover:text-ink"
            >
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
          )}

          {c.canEdit && (
            <button
              type="button"
              onClick={() => {
                setEditingId(c.id);
                setEditBody(c.body);
              }}
              className="inline-flex items-center gap-1 hover:text-ink"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}

          {c.canDelete && (
            <button
              type="button"
              onClick={() => void handleDelete(c.id)}
              className="inline-flex items-center gap-1 text-red-700 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}

          {user && user.id !== c.author.id && (
            <button
              type="button"
              onClick={() => {
                setReportingId(reportingId === c.id ? null : c.id);
                setReportReason('');
              }}
              className="inline-flex items-center gap-1 hover:text-red-700"
            >
              <Flag className="h-3.5 w-3.5" /> Report
            </button>
          )}
        </div>
      )}

      {reportingId === c.id && (
        <div className="mt-3 space-y-2 rounded-lg border border-border bg-canvas p-3">
          <input
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting this comment..."
            className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleReport(c.id)}
              disabled={busy}
            >
              Submit report
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setReportingId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {replyToId === c.id && (
        <form onSubmit={(e) => void handleCreate(e, c.id)} className="mt-3 space-y-2">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Write a reply... (use @username to mention someone)"
            rows={2}
            maxLength={1000}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy || !replyBody.trim()}>
              Post reply
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setReplyToId(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {c.replies && c.replies.length > 0 && (
        <div className="mt-2 space-y-2">{c.replies.map((r) => renderNode(r, true))}</div>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-accent" />
          Discussion ({data?.comments.length ?? 0})
        </CardTitle>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-canvas p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSort('top')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              sort === 'top' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            Top
          </button>
          <button
            type="button"
            onClick={() => setSort('new')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              sort === 'new' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            Newest
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {errorMsg}
          </div>
        )}
        {notice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {notice}
          </div>
        )}

        {user ? (
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-2">
            <textarea
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Ask a question or start a conversation... (mention with @username)"
              rows={3}
              maxLength={1000}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{newBody.length}/1000 · Edit window: 15 min</span>
              <Button type="submit" size="sm" disabled={busy || !newBody.trim()}>
                Post comment
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-muted">
            <Link to="/login" className="font-medium text-accent hover:underline">
              Log in
            </Link>{' '}
            to join the discussion or upvote comments.
          </p>
        )}

        {isLoading ? (
          <p className="text-sm text-muted">Loading comments...</p>
        ) : data && data.comments.length === 0 ? (
          <p className="text-sm text-muted">No comments yet. Start the discussion above.</p>
        ) : (
          <div className="space-y-3">{data?.comments.map((c) => renderNode(c))}</div>
        )}
      </CardContent>
    </Card>
  );
}
