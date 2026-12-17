import { Link } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card>
          <CardHeader>
            <h1 className="font-serif text-3xl tracking-tight">Privacy Notice</h1>
            <p className="text-sm text-muted">
              Aligned with India DPDP Act principles · Last updated: December 2026
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted">
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">1. What Data We Collect</h2>
              <p>
                We collect your account details (name, email, username) and tester matching fields
                (age group, city/state, profession, life stage, sector interests, and problem
                areas), plus optional bio, college, company, and LinkedIn profile link.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">2. Why We Use Your Data</h2>
              <p>
                Your profile data is used strictly to match you with relevant startup ideas and to
                power aggregated audience-segment breakdowns in founder reports.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">3. Segment &amp; Report Privacy</h2>
              <p>
                Shared founder reports never reveal individual tester names, and audience segments
                with fewer than 3 respondents are hidden to protect anonymity.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">4. Your Rights</h2>
              <p>
                You can update your profile and email notification preferences anytime in{' '}
                <Link to="/settings" className="text-accent hover:underline">
                  Settings
                </Link>
                , and export or permanently delete your personal data (with reviews anonymised).
              </p>
            </section>
            <div className="pt-2">
              <Link to="/signup" className="font-medium text-accent hover:underline">
                Back to Sign up
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
