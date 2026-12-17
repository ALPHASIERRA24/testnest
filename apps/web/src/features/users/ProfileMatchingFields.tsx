import {
  AGE_GROUPS,
  AGE_GROUP_LABELS,
  INDIAN_CITIES,
  LIFE_STAGES,
  LIFE_STAGE_LABELS,
  PROFESSIONS,
  PROFESSION_LABELS,
  PROBLEM_AREAS,
  PROBLEM_AREA_LABELS,
  SECTORS,
  SECTOR_LABELS,
  type AgeGroup,
  type LifeStage,
  type ProblemArea,
  type Profession,
  type Sector,
} from '@testnest/shared';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface ProfileFieldValues {
  ageGroup: AgeGroup;
  city: string;
  state: string;
  profession: Profession;
  lifeStage: LifeStage;
  interests: Sector[];
  problems: ProblemArea[];
  bio?: string;
  college?: string;
  company?: string;
  linkedinUrl?: string;
}

interface ProfileMatchingFieldsProps {
  values: ProfileFieldValues;
  onChange: <K extends keyof ProfileFieldValues>(field: K, value: ProfileFieldValues[K]) => void;
  errors?: Partial<Record<keyof ProfileFieldValues, string>>;
}

export function ProfileMatchingFields({ values, onChange, errors }: ProfileMatchingFieldsProps) {
  const toggleInterest = (sector: Sector) => {
    const exists = values.interests.includes(sector);
    if (exists) {
      onChange(
        'interests',
        values.interests.filter((s) => s !== sector),
      );
    } else if (values.interests.length < 8) {
      onChange('interests', [...values.interests, sector]);
    }
  };

  const toggleProblem = (problem: ProblemArea) => {
    const exists = values.problems.includes(problem);
    if (exists) {
      onChange(
        'problems',
        values.problems.filter((p) => p !== problem),
      );
    } else if (values.problems.length < 6) {
      onChange('problems', [...values.problems, problem]);
    }
  };

  const handleCityChange = (nextCity: string) => {
    onChange('city', nextCity);
    const match = INDIAN_CITIES.find(
      (item) => item.city.toLowerCase() === nextCity.trim().toLowerCase(),
    );
    if (match) {
      onChange('state', match.state);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-age">Age group</Label>
          <select
            id="profile-age"
            value={values.ageGroup}
            onChange={(e) => onChange('ageGroup', e.target.value as AgeGroup)}
            className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {AGE_GROUPS.map((ag) => (
              <option key={ag} value={ag}>
                {AGE_GROUP_LABELS[ag]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-lifestage">Life stage</Label>
          <select
            id="profile-lifestage"
            value={values.lifeStage}
            onChange={(e) => onChange('lifeStage', e.target.value as LifeStage)}
            className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {LIFE_STAGES.map((ls) => (
              <option key={ls} value={ls}>
                {LIFE_STAGE_LABELS[ls]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-city">City</Label>
          <Input
            id="profile-city"
            list="indian-cities-list"
            placeholder="e.g. Pune"
            value={values.city}
            onChange={(e) => handleCityChange(e.target.value)}
          />
          <datalist id="indian-cities-list">
            {INDIAN_CITIES.map((item) => (
              <option key={item.city} value={item.city}>
                {item.city}, {item.state}
              </option>
            ))}
          </datalist>
          {errors?.city && <p className="text-xs text-red-700">{errors.city}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-state">State</Label>
          <Input
            id="profile-state"
            placeholder="e.g. Maharashtra"
            value={values.state}
            onChange={(e) => onChange('state', e.target.value)}
          />
          {errors?.state && <p className="text-xs text-red-700">{errors.state}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-profession">Profession</Label>
        <select
          id="profile-profession"
          value={values.profession}
          onChange={(e) => onChange('profession', e.target.value as Profession)}
          className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {PROFESSIONS.map((prof) => (
            <option key={prof} value={prof}>
              {PROFESSION_LABELS[prof]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Interests (1–8 sectors)</Label>
          <span className="text-xs text-muted">{values.interests.length}/8 selected</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((sector) => {
            const selected = values.interests.includes(sector);
            return (
              <button
                key={sector}
                type="button"
                onClick={() => toggleInterest(sector)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-border bg-surface text-ink hover:bg-canvas'
                }`}
              >
                {SECTOR_LABELS[sector]}
              </button>
            );
          })}
        </div>
        {errors?.interests && <p className="text-xs text-red-700">{errors.interests}</p>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Problems I care about (1–6)</Label>
          <span className="text-xs text-muted">{values.problems.length}/6 selected</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PROBLEM_AREAS.map((problem) => {
            const selected = values.problems.includes(problem);
            return (
              <button
                key={problem}
                type="button"
                onClick={() => toggleProblem(problem)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-border bg-surface text-ink hover:bg-canvas'
                }`}
              >
                {PROBLEM_AREA_LABELS[problem]}
              </button>
            );
          })}
        </div>
        {errors?.problems && <p className="text-xs text-red-700">{errors.problems}</p>}
      </div>

      <div className="space-y-1.5 pt-1">
        <Label htmlFor="profile-bio">Bio (optional, max 300 chars)</Label>
        <textarea
          id="profile-bio"
          rows={3}
          maxLength={300}
          placeholder="What do you build or enjoy testing?"
          value={values.bio ?? ''}
          onChange={(e) => onChange('bio', e.target.value)}
          className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        {errors?.bio && <p className="text-xs text-red-700">{errors.bio}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-college">College (optional)</Label>
          <Input
            id="profile-college"
            placeholder="e.g. COEP Pune"
            value={values.college ?? ''}
            onChange={(e) => onChange('college', e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-company">Company (optional)</Label>
          <Input
            id="profile-company"
            placeholder="e.g. Acme Tech"
            value={values.company ?? ''}
            onChange={(e) => onChange('company', e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-linkedin">LinkedIn URL (optional)</Label>
        <Input
          id="profile-linkedin"
          type="url"
          placeholder="https://www.linkedin.com/in/your-handle"
          value={values.linkedinUrl ?? ''}
          onChange={(e) => onChange('linkedinUrl', e.target.value)}
        />
        {errors?.linkedinUrl && <p className="text-xs text-red-700">{errors.linkedinUrl}</p>}
      </div>
    </div>
  );
}
