import { expect, test } from '@playwright/test';

async function getVerificationToken(
  request: { get: (url: string) => Promise<{ ok: () => boolean; json: () => Promise<unknown> }> },
  email: string,
): Promise<string> {
  for (let attempt = 0; attempt < 15; attempt++) {
    const res = await request.get('/api/v1/auth/test-outbox');
    if (res.ok()) {
      const data = (await res.json()) as {
        emails: Array<{ to: string; actionUrl: string }>;
      };
      const match = [...data.emails]
        .reverse()
        .find((m) => m.to.toLowerCase() === email.toLowerCase());
      if (match) {
        const token = new URL(match.actionUrl).searchParams.get('token');
        if (token) return token;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for verification email for ${email}`);
}

test.describe('Golden Path E2E & OpenAPI Docs', () => {
  test('serves interactive OpenAPI documentation at /docs', async ({ page }) => {
    await page.goto('http://localhost:4000/docs/');
    await expect(page).toHaveTitle(/TestNest API Docs/i);
    await expect(page.locator('#swagger-ui')).toBeVisible();
  });

  test('founder signs up, verifies, onboards, publishes idea -> matched tester reviews -> founder sees report', async ({
    browser,
    page,
  }) => {
    const runId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const founderEmail = `e2e_fnd_${runId}@testnest.dev`;
    const founderUsername = `e2efnd_${runId}`.toLowerCase();
    const testerEmail = `e2e_tst_${runId}@testnest.dev`;
    const testerUsername = `e2etst_${runId}`.toLowerCase();
    const ideaTitle = `E2E LedgerUPI ${runId}`;

    // 1. Founder signs up via UI
    await page.goto('/signup');
    await page.fill('#signup-name', 'E2E Founder');
    await page.fill('#signup-email', founderEmail);
    await page.fill('#signup-password', 'Password123!');
    await page.locator('input[type="checkbox"]').first().check();
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    // 2. Verify founder email using test-only outbox
    const founderToken = await getVerificationToken(page.request, founderEmail);
    await page.goto(`/verify-email?token=${encodeURIComponent(founderToken)}`);
    await expect(page.getByText('Your email is verified!')).toBeVisible();

    // 3. Complete 3-step onboarding as Founder
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /^Founder\b/i }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.fill('#onboarding-username', founderUsername);
    await expect(page.getByText(`@${founderUsername} is available!`)).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.fill('#profile-city', 'Pune');
    await page.getByRole('button', { name: 'FinTech' }).click();
    await page.getByRole('button', { name: 'Saving money' }).click();
    await page.getByRole('button', { name: 'Finish setup' }).click();

    await expect(page).toHaveURL(/\/$/);

    // 4. Create & publish an idea
    await page.goto('/ideas/new');
    await page.fill('#idea-title', ideaTitle);
    await page.fill(
      '#idea-pitch',
      'Automated recurring expense ledger synced directly with UPI alerts.',
    );
    await page.fill(
      '#idea-problem',
      'Roommates and flatmates spend way too long manually tracking rent, maid, and grocery UPI transfers each month.',
    );
    await page.fill(
      '#idea-how',
      'Connect flatmate handles once, schedule shared monthly categories, and dispatch instant one-tap UPI split links.',
    );
    await page.getByRole('button', { name: 'Publish idea' }).click();

    await expect(page).toHaveURL(/\/ideas\/(?!new$)[^/]+$/);
    const ideaUrl = new URL(page.url());
    const ideaId = ideaUrl.pathname.split('/').pop()!;
    await expect(page.getByRole('heading', { name: ideaTitle })).toBeVisible();

    // 5. Second context: matched tester signs up, verifies, onboards, checks /feed, and submits structured review
    const testerContext = await browser.newContext();
    const testerPage = await testerContext.newPage();

    try {
      await testerPage.goto('/signup');
      await testerPage.fill('#signup-name', 'E2E Tester');
      await testerPage.fill('#signup-email', testerEmail);
      await testerPage.fill('#signup-password', 'Password123!');
      await testerPage.locator('input[type="checkbox"]').first().check();
      await testerPage.getByRole('button', { name: 'Create account' }).click();
      await expect(testerPage).toHaveURL(/\/onboarding/);

      const testerToken = await getVerificationToken(testerPage.request, testerEmail);
      await testerPage.goto(`/verify-email?token=${encodeURIComponent(testerToken)}`);
      await expect(testerPage.getByText('Your email is verified!')).toBeVisible();

      await testerPage.goto('/onboarding');
      await testerPage.getByRole('button', { name: /^Tester\b/i }).click();
      await testerPage.getByRole('button', { name: 'Continue' }).click();

      await testerPage.fill('#onboarding-username', testerUsername);
      await expect(testerPage.getByText(`@${testerUsername} is available!`)).toBeVisible();
      await testerPage.getByRole('button', { name: 'Continue' }).click();

      await testerPage.fill('#profile-city', 'Pune');
      await testerPage.getByRole('button', { name: 'FinTech' }).click();
      await testerPage.getByRole('button', { name: 'Saving money' }).click();
      await testerPage.getByRole('button', { name: 'Finish setup' }).click();

      await expect(testerPage).toHaveURL(/\/$/);

      // Open Matched Feed and find founder's newly published idea
      await testerPage.goto('/feed');
      const ideaLink = testerPage.getByRole('link', { name: ideaTitle }).first();
      await expect(ideaLink).toBeVisible();
      await ideaLink.click();

      await expect(testerPage).toHaveURL(new RegExp(`/ideas/${ideaId}$`));

      // Install Playwright clock to pass the 45-second anti-spam review timer cleanly
      await testerPage.clock.install();
      await testerPage.getByRole('link', { name: 'Start review' }).click();
      await expect(testerPage).toHaveURL(new RegExp(`/ideas/${ideaId}/review$`));
      await expect(testerPage.locator('#problemSolved')).toBeVisible();

      await testerPage.clock.fastForward(47_000);
      await testerPage.fill(
        '#problemSolved',
        'Completely eliminates manual end-of-month WhatsApp rent math and forgotten utility splits.',
      );
      await testerPage.fill(
        '#worry',
        'Concerned about whether less tech-savvy flatmates will approve UPI mandate reminders cleanly.',
      );
      await testerPage.fill('#mainBenefit', 'Zero-drama shared rent and utility tracking.');
      await testerPage.getByRole('button', { name: 'Submit structured review' }).click();

      await expect(testerPage).toHaveURL(new RegExp(`/ideas/${ideaId}$`));
      await expect(testerPage.getByText('Review submitted')).toBeVisible();

      // 6. Founder opens the Human Report and sees the tester's review + 100% Very Disappointed benchmark
      await page.goto(`/ideas/${ideaId}/report`);
      await expect(page.getByText('Very disappointed: 100%')).toBeVisible();
      await expect(page.getByText('Zero-drama shared rent and utility tracking.')).toBeVisible();
    } finally {
      await testerPage.request.delete('/api/v1/me').catch(() => undefined);
      await testerContext.close();
      await page.request.delete(`/api/v1/ideas/${ideaId}`).catch(() => undefined);
      await page.request.delete('/api/v1/me').catch(() => undefined);
    }
  });
});
