import { useQuery } from '@tanstack/react-query';
import {
  AGE_GROUPS,
  AGE_GROUP_LABELS,
  IDEA_STAGES,
  IDEA_STAGE_LABELS,
  ideaUpsertSchema,
  LIFE_STAGES,
  LIFE_STAGE_LABELS,
  MAX_IMAGES_PER_IDEA,
  MAX_IMAGE_BYTES,
  MAX_VIDEOS_PER_IDEA,
  MAX_VIDEO_BYTES,
  PAY_MODES,
  PROBLEM_AREAS,
  PROBLEM_AREA_LABELS,
  PROFESSIONS,
  PROFESSION_LABELS,
  PROTOTYPE_TYPES,
  SECTORS,
  SECTOR_LABELS,
  type AgeGroup,
  type CustomQuestionInput,
  type IdeaMediaInput,
  type IdeaStage,
  type IdeaTrack,
  type IdeaUpsertInput,
  type IdeaVisibility,
  type LifeStage,
  type PayMode,
  type ProblemArea,
  type Profession,
  type PrototypeType,
  type Sector,
} from '@testnest/shared';
import { Eye, ImagePlus, Plus, Trash2, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MobileNav } from '@/components/layout/MobileNav';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createIdea,
  fetchIdeaDetail,
  fetchUploadStatus,
  publishIdea,
  updateIdea,
  uploadMediaFile,
} from '@/features/ideas/api';
import { ApiClientError } from '@/lib/api';

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function IdeaEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const { data: existingIdeaRes } = useQuery({
    queryKey: ['ideas', 'detail', id],
    queryFn: () => fetchIdeaDetail(id!),
    enabled: isEdit,
  });
  const existingIdea = existingIdeaRes && !existingIdeaRes.locked ? existingIdeaRes.idea : null;

  const { data: uploadStatus } = useQuery({
    queryKey: ['uploads', 'status'],
    queryFn: fetchUploadStatus,
  });

  const [previewMode, setPreviewMode] = useState(false);
  const [title, setTitle] = useState('');
  const [pitch, setPitch] = useState('');
  const [problem, setProblem] = useState('');
  const [howItWorks, setHowItWorks] = useState('');
  const [category, setCategory] = useState<Sector>('FINTECH');
  const [stage, setStage] = useState<IdeaStage>('JUST_AN_IDEA');
  const [track, setTrack] = useState<IdeaTrack>('THEORY');
  const [durationDays, setDurationDays] = useState<number>(14);
  const [prototypeType, setPrototypeType] = useState<PrototypeType>('WEBSITE');
  const [prototypeUrl, setPrototypeUrl] = useState('');
  const [visibility, setVisibility] = useState<IdeaVisibility>('PUBLIC');
  const [showToInvestors, setShowToInvestors] = useState(false);
  const [payMode, setPayMode] = useState<PayMode>('MONTHLY');

  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>([]);
  const [professions, setProfessions] = useState<Profession[]>([]);
  const [lifeStages, setLifeStages] = useState<LifeStage[]>([]);
  const [interests, setInterests] = useState<Sector[]>([]);
  const [problems, setProblems] = useState<ProblemArea[]>([]);
  const [citiesText, setCitiesText] = useState('');

  const [customQuestions, setCustomQuestions] = useState<CustomQuestionInput[]>([]);
  const [media, setMedia] = useState<IdeaMediaInput[]>([]);
  const [uploading, setUploading] = useState(false);
  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!existingIdea) return;
    setTitle(existingIdea.title);
    setPitch(existingIdea.pitch);
    setProblem(existingIdea.problem);
    setHowItWorks(existingIdea.howItWorks);
    setCategory(existingIdea.category);
    setStage(existingIdea.stage);
    setTrack(existingIdea.track);
    setDurationDays(existingIdea.durationDays);
    if (existingIdea.prototypeType) setPrototypeType(existingIdea.prototypeType);
    setPrototypeUrl(existingIdea.prototypeUrl ?? '');
    setVisibility(existingIdea.visibility);
    setShowToInvestors(existingIdea.showToInvestors);
    setPayMode(existingIdea.payMode);
    setAgeGroups(existingIdea.target.ageGroups);
    setProfessions(existingIdea.target.professions);
    setLifeStages(existingIdea.target.lifeStages);
    setInterests(existingIdea.target.interests);
    setProblems(existingIdea.target.problems);
    setCitiesText(existingIdea.target.cities.join(', '));
    setCustomQuestions(
      existingIdea.customQuestions.map((q) => ({
        text: q.text,
        type: q.type,
        options: q.options,
      })),
    );
    setMedia(
      existingIdea.media.map((m) => ({
        type: m.type,
        url: m.url,
        publicId: m.publicId,
        order: m.order,
      })),
    );
  }, [existingIdea]);

  const handleTrackChange = (nextTrack: IdeaTrack) => {
    setTrack(nextTrack);
    setDurationDays(nextTrack === 'THEORY' ? 14 : 30);
  };

  const addQuestion = () => {
    if (customQuestions.length >= 3) return;
    setCustomQuestions((prev) => [...prev, { text: '', type: 'TEXT', options: [] }]);
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    resourceType: 'image' | 'video',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMessage(null);

    const imageCount = media.filter((m) => m.type === 'IMAGE').length;
    const videoCount = media.filter((m) => m.type === 'VIDEO').length;

    if (resourceType === 'image' && imageCount >= MAX_IMAGES_PER_IDEA) {
      setErrorMessage('Maximum 6 images allowed per idea.');
      return;
    }
    if (resourceType === 'video' && videoCount >= MAX_VIDEOS_PER_IDEA) {
      setErrorMessage('Maximum 1 short video allowed per idea.');
      return;
    }

    const maxBytes = resourceType === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    if (file.size > maxBytes) {
      setErrorMessage(
        resourceType === 'image'
          ? 'Image must be 5 MB or smaller.'
          : 'Video must be 50 MB or smaller.',
      );
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadMediaFile(file, resourceType, media.length);
      setMedia((prev) => [...prev, uploaded]);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Media upload failed.',
      );
    } finally {
      setUploading(false);
    }
  };

  const buildPayload = (): IdeaUpsertInput => ({
    title,
    pitch,
    problem,
    howItWorks,
    category,
    stage,
    track,
    durationDays,
    prototypeType: track === 'PROTOTYPE' ? prototypeType : null,
    prototypeUrl: prototypeUrl.trim() || null,
    visibility,
    showToInvestors,
    payMode,
    target: {
      ageGroups,
      professions,
      lifeStages,
      interests,
      problems,
      cities: citiesText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    },
    customQuestions: customQuestions.map((q) => ({
      text: q.text,
      type: q.type,
      options: q.type === 'CHOICE' ? q.options.map((o) => o.trim()).filter(Boolean) : [],
    })),
    media,
  });

  const handleSave = async (shouldPublish: boolean) => {
    setErrorMessage(null);
    const parsed = ideaUpsertSchema.safeParse(buildPayload());
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMessage(
        firstIssue
          ? `${firstIssue.path.join('.') || 'Form'}: ${firstIssue.message}`
          : 'Check form inputs.',
      );
      return;
    }

    setSavingMode(shouldPublish ? 'publish' : 'draft');
    try {
      const saved =
        isEdit && id ? await updateIdea(id, parsed.data) : await createIdea(parsed.data);
      const finalIdea = shouldPublish ? await publishIdea(saved.id) : saved;
      navigate(`/ideas/${finalIdea.id}`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Unable to save idea right now.',
      );
    } finally {
      setSavingMode(null);
    }
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink md:pb-12">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl tracking-tight">
              {isEdit ? 'Edit Idea Draft' : 'Post a Startup Idea'}
            </h1>
            <p className="text-sm text-muted">
              Save as a draft first, preview it, and publish when ready for real testers.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewMode((p) => !p)}
          >
            <Eye className="h-4 w-4" />
            {previewMode ? 'Back to editor' : 'Preview'}
          </Button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        )}

        {previewMode ? (
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap gap-2">
                <Badge>{SECTOR_LABELS[category]}</Badge>
                <Badge variant="outline">{IDEA_STAGE_LABELS[stage]}</Badge>
                <Badge variant="success">
                  {track === 'PROTOTYPE' ? 'Prototype Test' : 'Theory Test'} · {durationDays}d
                </Badge>
                <Badge variant={visibility === 'PRIVATE' ? 'warning' : 'outline'}>
                  {visibility}
                </Badge>
              </div>
              <h2 className="font-serif text-3xl">{title || 'Untitled idea'}</h2>
              <p className="text-muted">{pitch || 'Your one-line pitch appears here.'}</p>
              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <h3 className="font-semibold">Problem it solves</h3>
                <p className="whitespace-pre-line text-muted">{problem || '—'}</p>
              </div>
              <div className="space-y-2 text-sm">
                <h3 className="font-semibold">How it works</h3>
                <p className="whitespace-pre-line text-muted">{howItWorks || '—'}</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>1. Core Idea</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="idea-title">Title (3–80 chars)</Label>
                    <span className="text-xs text-muted">{title.trim().length}/80</span>
                  </div>
                  <Input
                    id="idea-title"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. KhataSplit — Smart UPI Expense Circles"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="idea-pitch">One-line pitch (10–140 chars)</Label>
                    <span className="text-xs text-muted">{pitch.trim().length}/140</span>
                  </div>
                  <Input
                    id="idea-pitch"
                    maxLength={140}
                    value={pitch}
                    onChange={(e) => setPitch(e.target.value)}
                    placeholder="Auto-split recurring UPI bills for Indian flatmates in one tap."
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="idea-category">Category</Label>
                    <select
                      id="idea-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Sector)}
                      className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                    >
                      {SECTORS.map((s) => (
                        <option key={s} value={s}>
                          {SECTOR_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="idea-stage">Stage</Label>
                    <select
                      id="idea-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value as IdeaStage)}
                      className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                    >
                      {IDEA_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {IDEA_STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="idea-problem">Problem it solves (20–1,000 chars)</Label>
                    <span
                      className={`text-xs ${problem.trim().length >= 20 ? 'text-muted' : 'text-amber-700'}`}
                    >
                      {problem.trim().length}/1000 (min 20)
                    </span>
                  </div>
                  <textarea
                    id="idea-problem"
                    rows={4}
                    maxLength={1000}
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="idea-how">How it works (20–1,500 chars)</Label>
                    <span
                      className={`text-xs ${howItWorks.trim().length >= 20 ? 'text-muted' : 'text-amber-700'}`}
                    >
                      {howItWorks.trim().length}/1500 (min 20)
                    </span>
                  </div>
                  <textarea
                    id="idea-how"
                    rows={4}
                    maxLength={1500}
                    value={howItWorks}
                    onChange={(e) => setHowItWorks(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>2. Track, Duration &amp; Visibility</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleTrackChange('THEORY')}
                    className={`rounded-card border p-4 text-left ${
                      track === 'THEORY' ? 'border-accent bg-accent/5' : 'border-border'
                    }`}
                  >
                    <p className="font-semibold">Theory Test (7 or 14 days)</p>
                    <p className="text-xs text-muted">Validate raw concepts before building.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTrackChange('PROTOTYPE')}
                    className={`rounded-card border p-4 text-left ${
                      track === 'PROTOTYPE' ? 'border-accent bg-accent/5' : 'border-border'
                    }`}
                  >
                    <p className="font-semibold">Prototype Test (30, 45, or 60 days)</p>
                    <p className="text-xs text-muted">
                      Share a live link with retention check-ins.
                    </p>
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="idea-duration">Duration</Label>
                    <select
                      id="idea-duration"
                      value={durationDays}
                      onChange={(e) => setDurationDays(Number(e.target.value))}
                      className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                    >
                      {(track === 'THEORY' ? [7, 14] : [30, 45, 60]).map((d) => (
                        <option key={d} value={d}>
                          {d} days
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="idea-paymode">Pricing question unit</Label>
                    <select
                      id="idea-paymode"
                      value={payMode}
                      onChange={(e) => setPayMode(e.target.value as PayMode)}
                      className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                    >
                      {PAY_MODES.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm === 'MONTHLY' ? 'Per month (₹/mo)' : 'One-time (₹)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {track === 'PROTOTYPE' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="proto-type">Prototype type</Label>
                      <select
                        id="proto-type"
                        value={prototypeType}
                        onChange={(e) => setPrototypeType(e.target.value as PrototypeType)}
                        className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
                      >
                        {PROTOTYPE_TYPES.map((pt) => (
                          <option key={pt} value={pt}>
                            {pt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proto-url">Prototype link (https://)</Label>
                      <Input
                        id="proto-url"
                        type="url"
                        value={prototypeUrl}
                        onChange={(e) => setPrototypeUrl(e.target.value)}
                        placeholder="https://myapp.com"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-border pt-4">
                  <Label>Visibility</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setVisibility('PUBLIC')}
                      className={`rounded-card border p-3.5 text-left ${
                        visibility === 'PUBLIC' ? 'border-accent bg-accent/5' : 'border-border'
                      }`}
                    >
                      <p className="text-sm font-semibold">Public (Recommended)</p>
                      <p className="text-xs text-muted">
                        Gets more testers, appears in Explore &amp; Search, and builds community.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('PRIVATE')}
                      className={`rounded-card border p-3.5 text-left ${
                        visibility === 'PRIVATE' ? 'border-accent bg-accent/5' : 'border-border'
                      }`}
                    >
                      <p className="text-sm font-semibold">Private</p>
                      <p className="text-xs text-muted">
                        Only matched testers see it after accepting confidentiality terms.
                      </p>
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>3. Target Audience (leave empty for &ldquo;Anyone&rdquo;)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Age groups</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {AGE_GROUPS.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAgeGroups((p) => toggleItem(p, a))}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          ageGroups.includes(a)
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {AGE_GROUP_LABELS[a]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Life stages</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {LIFE_STAGES.map((ls) => (
                      <button
                        key={ls}
                        type="button"
                        onClick={() => setLifeStages((p) => toggleItem(p, ls))}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          lifeStages.includes(ls)
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {LIFE_STAGE_LABELS[ls]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Professions</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {PROFESSIONS.map((pr) => (
                      <button
                        key={pr}
                        type="button"
                        onClick={() => setProfessions((p) => toggleItem(p, pr))}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          professions.includes(pr)
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {PROFESSION_LABELS[pr]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Tester interests</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {SECTORS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setInterests((p) => toggleItem(p, s))}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          interests.includes(s)
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {SECTOR_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Problems they care about</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {PROBLEM_AREAS.map((pa) => (
                      <button
                        key={pa}
                        type="button"
                        onClick={() => setProblems((p) => toggleItem(p, pa))}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          problems.includes(pa)
                            ? 'border-accent bg-accent text-accent-foreground'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {PROBLEM_AREA_LABELS[pa]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="target-cities">Target cities (comma-separated, optional)</Label>
                  <Input
                    id="target-cities"
                    value={citiesText}
                    onChange={(e) => setCitiesText(e.target.value)}
                    placeholder="e.g. Pune, Bengaluru, Mumbai (leave blank for anywhere)"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>4. Media &amp; Custom Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2.5">
                  <Label>
                    Screenshots &amp; Demo Video (up to 6 images ≤ 5 MB, 1 video ≤ 50 MB)
                  </Label>
                  {uploadStatus && !uploadStatus.configured ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      Cloudinary media uploads are not configured yet (check{' '}
                      <code>CLOUDINARY_API_KEY</code> in <code>apps/api/.env</code>). You can still
                      post your idea without media.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium hover:bg-canvas">
                        <ImagePlus className="h-4 w-4 text-accent" />
                        <span>{uploading ? 'Uploading...' : 'Add image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          onChange={(e) => void handleFileUpload(e, 'image')}
                          className="hidden"
                        />
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium hover:bg-canvas">
                        <Video className="h-4 w-4 text-accent" />
                        <span>{uploading ? 'Uploading...' : 'Add short video'}</span>
                        <input
                          type="file"
                          accept="video/*"
                          disabled={uploading}
                          onChange={(e) => void handleFileUpload(e, 'video')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {media.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                      {media.map((m, idx) => (
                        <div
                          key={m.publicId}
                          className="relative overflow-hidden rounded-lg border border-border"
                        >
                          {m.type === 'IMAGE' ? (
                            <img
                              src={m.url}
                              alt="Uploaded media"
                              className="h-28 w-full object-cover"
                            />
                          ) : (
                            <video src={m.url} className="h-28 w-full object-cover" />
                          )}
                          <button
                            type="button"
                            onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute right-1.5 top-1.5 rounded bg-black/70 p-1 text-white"
                            aria-label="Remove media"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex items-center justify-between">
                    <Label>Custom founder questions (0–3)</Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addQuestion}
                      disabled={customQuestions.length >= 3}
                    >
                      <Plus className="h-4 w-4" /> Add question
                    </Button>
                  </div>

                  {customQuestions.map((q, idx) => (
                    <div key={idx} className="space-y-2 rounded-lg border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          value={q.text}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, text: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder={`Question ${idx + 1}`}
                        />
                        <select
                          value={q.type}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      type: e.target.value as 'TEXT' | 'CHOICE',
                                      options: e.target.value === 'CHOICE' ? ['Yes', 'No'] : [],
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="h-10 rounded-lg border border-border bg-surface px-2.5 text-sm"
                        >
                          <option value="TEXT">Short text</option>
                          <option value="CHOICE">Single choice</option>
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setCustomQuestions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {q.type === 'CHOICE' && (
                        <Input
                          value={q.options.join(', ')}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      options: e.target.value.split(','),
                                    }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Comma-separated options (2–5), e.g. Daily, Weekly, Never"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {errorMessage}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={savingMode !== null}
                onClick={() => void handleSave(false)}
              >
                {savingMode === 'draft' ? 'Saving draft...' : 'Save as draft'}
              </Button>
              <Button
                type="button"
                disabled={savingMode !== null}
                onClick={() => void handleSave(true)}
              >
                {savingMode === 'publish' ? 'Publishing...' : 'Publish idea'}
              </Button>
            </div>
          </div>
        )}
      </main>
      <MobileNav />
    </div>
  );
}
