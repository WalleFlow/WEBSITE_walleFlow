import { expect, test } from '@playwright/test';
import {
  captureLeadEvents,
  cleanup,
  contactPath,
  db,
  fillLead,
  form,
  identity,
  leadEvents,
  leadsFor,
  messages,
  rateKeys,
  successText,
  useIdentity,
  validLead,
  type Locale,
  type TestIdentity,
} from './contact-helpers';

const used: TestIdentity[] = [];
function who(tag: string) {
  const value = identity(tag);
  used.push(value);
  return value;
}

test.afterEach(async () => {
  for (const value of used.splice(0)) await cleanup(value);
});

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  test(`happy path (${locale}): lead stored with attribution, success shown, event fired`, async ({ page }) => {
    test.setTimeout(60_000);
    const person = who(`happy-${locale}`);
    await useIdentity(page, person);
    await captureLeadEvents(page);
    const query = `utm_source=e2e&utm_medium=test&utm_campaign=phase4-${locale}&utm_term=contact&utm_content=form&gclid=e2e-gclid-${locale}`;
    await page.goto(`${contactPath[locale]}?${query}`);

    await fillLead(page, locale, validLead(person));
    await form(page, locale).submit.click();

    const success = page.getByTestId('lead-success');
    await expect(success).toContainText(successText(locale, 'Ana', person.email), { timeout: 30_000 });
    await expect(success).toBeFocused();
    await expect(page.getByTestId('lead-status')).toHaveText(successText(locale, 'Ana', person.email));

    const events = await leadEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      businessType: 'rentals',
      monthlyVolume: '10k_50k',
      locale,
      variant: 'full',
      landingSlug: null,
      sourcePath: contactPath[locale],
    });
    expect(JSON.stringify(events[0])).not.toContain(person.email);

    const rows = await leadsFor(person.email);
    expect(rows).toHaveLength(1);
    const lead = rows[0]!;
    expect(lead).toMatchObject({
      name: 'Ana Prueba',
      email: person.email,
      company: 'E2E Boats LLC',
      phone: '+13055550100',
      business_type: 'rentals',
      monthly_volume: '10k_50k',
      locale,
      source_path: contactPath[locale],
      landing_slug: null,
      utm_source: 'e2e',
      utm_medium: 'test',
      utm_campaign: `phase4-${locale}`,
      utm_term: 'contact',
      utm_content: 'form',
      gclid: `e2e-gclid-${locale}`,
      consent_privacy: true,
      consent_marketing: true,
      status: 'new',
      event_id: events[0]!.eventId,
    });
    expect(lead.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(lead.ip_hash).not.toContain(person.ip);
    expect(lead.user_agent?.length ?? 0).toBeLessThanOrEqual(300);

    // Both rate-limit hits were recorded under hashed keys.
    const keys = rateKeys(person);
    const { count } = await db()
      .from('rate_limit_hits')
      .select('id', { count: 'exact', head: true })
      .in('key', [keys.ip, keys.email]);
    expect(count).toBe(2);

    await cleanup(person);
    expect(await leadsFor(person.email)).toHaveLength(0);
  });
}

test('honeypot filled: looks successful, nothing stored', async ({ page }) => {
  const person = who('honeypot');
  await useIdentity(page, person);
  await page.goto(contactPath.en);
  await fillLead(page, 'en', validLead(person));
  await form(page, 'en').honeypot.evaluate((input: HTMLInputElement) => {
    input.value = 'https://spam.example';
  });
  await form(page, 'en').submit.click();
  await expect(page.getByTestId('lead-success')).toBeVisible({ timeout: 30_000 });
  expect(await leadsFor(person.email)).toHaveLength(0);
});

test('too-fast submit: looks successful, nothing stored', async ({ page }) => {
  const person = who('too-fast');
  await useIdentity(page, person);
  // The client normally waits out the minimum time; a fake clock lets it believe 3 s passed
  // while the server's real clock sees well under 2 s since beginLead().
  await page.clock.install();
  await page.goto(contactPath.en);
  await fillLead(page, 'en', validLead(person));
  await expect(form(page, 'en').root).toHaveAttribute('data-lead-ready', 'true', { timeout: 30_000 });
  await page.clock.fastForward(3_000);
  await form(page, 'en').submit.click();
  await expect(page.getByTestId('lead-success')).toBeVisible({ timeout: 30_000 });
  expect(await leadsFor(person.email)).toHaveLength(0);
});

test('rate limit exceeded shows the rate message (es)', async ({ page }) => {
  const person = who('rate');
  await useIdentity(page, person);
  // Three accepted submissions for this email today already.
  const { error } = await db()
    .from('rate_limit_hits')
    .insert(Array.from({ length: 3 }, () => ({ key: rateKeys(person).email })));
  expect(error).toBeNull();

  await page.goto(contactPath.es);
  await fillLead(page, 'es', validLead(person));
  await form(page, 'es').submit.click();
  await expect(page.getByTestId('lead-form-error')).toHaveText(messages.es.errors.rateLimited, { timeout: 30_000 });
  await expect(page.getByTestId('lead-status')).toHaveText(messages.es.errors.rateLimited);
  expect(await leadsFor(person.email)).toHaveLength(0);
});

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  test(`server failure shows the generic error with the contact email (${locale})`, async ({ page }) => {
    const person = who(`server-${locale}`);
    await useIdentity(page, person);
    await page.goto(contactPath[locale]);
    await fillLead(page, locale, validLead(person));
    await expect(form(page, locale).root).toHaveAttribute('data-lead-ready', 'true', { timeout: 30_000 });
    await page.route(`**${contactPath[locale]}`, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 500, contentType: 'text/plain', body: 'Internal Server Error' })
        : route.continue(),
    );
    await form(page, locale).submit.click();

    const error = page.getByTestId('lead-form-error');
    const [before] = messages[locale].errors.generic.split('{email}');
    await expect(error).toContainText(before!.trim(), { timeout: 30_000 });
    const mail = error.getByRole('link');
    await expect(mail).toHaveAttribute('href', /^mailto:[^@\s]+@[^@\s]+$/);
    const address = (await mail.textContent()) ?? '';
    await expect(error).toHaveText(messages[locale].errors.generic.replace('{email}', address));
    // The form stays filled so the visitor can retry.
    await expect(form(page, locale).email).toHaveValue(person.email);
    expect(await leadsFor(person.email)).toHaveLength(0);
  });
}
