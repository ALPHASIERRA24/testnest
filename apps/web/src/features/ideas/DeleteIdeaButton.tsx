import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { deleteIdea } from '@/features/ideas/api';

interface DeleteIdeaButtonProps {
  ideaId: string;
  ideaTitle: string;
  onDeleted?: () => void;
}

/** Two-step inline delete confirmation button for idea owners. */
export function DeleteIdeaButton({ ideaId, ideaTitle, onDeleted }: DeleteIdeaButtonProps) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => deleteIdea(ideaId),
    onSuccess: async () => {
      setConfirming(false);
      setErrorMsg(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['me', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['ideas'] }),
        queryClient.invalidateQueries({ queryKey: ['users', 'public'] }),
      ]);
      onDeleted?.();
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete this idea right now.');
    },
  });

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setErrorMsg(null);
          setConfirming(true);
        }}
        className="border-danger/30 text-danger hover:bg-danger/5 hover:text-danger"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </Button>
    );
  }

  return (
    <div className="w-full rounded-control border border-danger/40 bg-white p-3 text-left text-xs">
      <p className="font-medium text-ink">
        Delete &ldquo;{ideaTitle}&rdquo;? This permanently removes its reviews, reactions, comments,
        and reports.
      </p>
      {errorMsg && (
        <p role="alert" className="mt-1 text-danger">
          {errorMsg}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          className="bg-danger text-white hover:bg-danger/90"
        >
          {mutation.isPending ? 'Deleting...' : 'Confirm delete'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={mutation.isPending}
          onClick={() => {
            setConfirming(false);
            setErrorMsg(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
