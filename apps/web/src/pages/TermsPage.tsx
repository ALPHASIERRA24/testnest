import { Link } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card>
          <CardHeader>
            <h1 className="font-serif text-3xl tracking-tight">Terms &amp; Conditions</h1>
            <p className="text-sm text-muted">Last updated: December 2026</p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted">
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">1. Eligibility (18+ Only)</h2>
              <p>
                You must be at least 18 years old to create a TestNest account, post startup ideas,
                or participate as a tester.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">2. Honest, Respectful Feedback</h2>
              <p>
                Reviews and comments must reflect your genuine perspective. Spam, copy-pasted
                answers, abusive remarks, and automated submissions are prohibited and may reduce
                your reputation or lead to account suspension.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">3. Private Idea Confidentiality</h2>
              <p>
                When a founder marks an idea as Private, matched testers must accept the
                confidentiality terms before viewing it and agree not to copy, redistribute, or
                publicly share confidential details.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-ink">4. Open Source &amp; AI Labels</h2>
              <p>
                TestNest&apos;s platform code is licensed under AGPL-3.0. AI market research
                summaries are estimates with cited web sources and do not replace real human
                validation or professional legal/financial advice.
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
