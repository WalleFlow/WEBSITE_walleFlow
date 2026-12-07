import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { contactPath, fillLead, form, messages, type Locale } from './contact-helpers';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const errors = messages[locale].errors;

  test.describe(`client validation (${locale})`, () => {
    test('empty submit shows every required error and focuses the first field', async ({ page }) => {
      await page.goto(contactPath[locale]);
      const f = form(page, locale);
      await f.submit.click();

      for (const key of ['name', 'email', 'company', 'businessType', 'monthlyVolume', 'consentPrivacy'] as const) {
        const field = f[key];
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        const describedBy = await field.getAttribute('aria-describedby');
        expect(describedBy).toBeTruthy();
        await expect(page.locator(`[id="${describedBy}"]`)).toHaveText(errors[key]);
      }
      await expect(f.name).toBeFocused();
      // Optional fields stay valid.
      await expect(f.phone).not.toHaveAttribute('aria-invalid', 'true');
      await expect(f.message).not.toHaveAttribute('aria-invalid', 'true');
    });

    test('invalid email and phone show their messages; fixing clears them', async ({ page }) => {
      await page.goto(contactPath[locale]);
      const f = form(page, locale);
      await fillLead(page, locale, {
        name: 'Ana Prueba',
        email: 'ana@',
        company: 'E2E Boats',
        phone: '12345',
        businessType: 'retail',
        monthlyVolume: 'unsure',
        consentPrivacy: true,
      });
      await f.submit.click();
      await expect(page.getByText(errors.email, { exact: true })).toBeVisible();
      await expect(page.getByText(errors.phone, { exact: true })).toBeVisible();
      await expect(f.email).toBeFocused();

      await f.email.fill('ana@example.com');
      await expect(page.getByText(errors.email, { exact: true })).toHaveCount(0);
      await f.phone.fill('+1 305 555 0100');
      await expect(page.getByText(errors.phone, { exact: true })).toHaveCount(0);
    });

    test('the phone group: US by default, number checked against the chosen country code', async ({ page }) => {
      await page.goto(contactPath[locale]);
      const f = form(page, locale);
      await expect(f.phoneCountry).toHaveValue('US');
      await expect(f.phoneCountry.locator('option').first()).toHaveAttribute('value', 'US');
      await expect(f.phone.locator('xpath=ancestor::fieldset[1]/legend')).toHaveText(messages[locale].form.phone);
      await fillLead(page, locale, {
        name: 'Ana Prueba',
        email: 'ana@example.com',
        company: 'E2E Boats',
        phoneCountry: 'GB',
        phone: '123',
        businessType: 'retail',
        monthlyVolume: 'unsure',
        consentPrivacy: true,
      });
      await f.submit.click();
      await expect(page.getByText(errors.phone, { exact: true })).toBeVisible();
      await expect(f.phone).toHaveAttribute('aria-invalid', 'true');
      await expect(f.phone).toBeFocused();
      await f.phone.fill('20 7946 0958');
      await expect(page.getByText(errors.phone, { exact: true })).toHaveCount(0);
    });

    test('"Other" shows a required detail field right below the business type', async ({ page }) => {
      await page.goto(contactPath[locale]);
      const f = form(page, locale);
      await expect(f.businessTypeOther).toHaveCount(0);
      await fillLead(page, locale, {
        name: 'Ana Prueba',
        email: 'ana@example.com',
        company: 'E2E Boats',
        businessType: 'other',
        monthlyVolume: 'unsure',
        consentPrivacy: true,
      });
      await expect(f.businessTypeOther).toBeVisible();
      // Next in the tab order after the business type select.
      await f.businessType.focus();
      await page.keyboard.press('Tab');
      await expect(f.businessTypeOther).toBeFocused();

      await f.submit.click();
      await expect(f.businessTypeOther).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByText(errors.businessTypeOther, { exact: true })).toBeVisible();
      await expect(f.businessTypeOther).toBeFocused();
      await f.businessTypeOther.fill('Food truck');
      await expect(page.getByText(errors.businessTypeOther, { exact: true })).toHaveCount(0);

      await f.businessType.selectOption('retail');
      await expect(f.businessTypeOther).toHaveCount(0);
    });

    test('short name and company show their messages', async ({ page }) => {
      await page.goto(contactPath[locale]);
      await fillLead(page, locale, { name: 'A', company: 'B' });
      await form(page, locale).submit.click();
      await expect(page.getByText(errors.name, { exact: true })).toBeVisible();
      await expect(page.getByText(errors.company, { exact: true })).toBeVisible();
    });

    for (const width of [390, 1440]) {
      test(`axe at ${width}px: empty and with errors`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(contactPath[locale]);
        await page.evaluate(() => document.fonts.ready);
        const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
        const summarize = (violations: { id: string; nodes: { target: unknown[] }[] }[]) =>
          violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

        const empty = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(summarize(empty.violations)).toEqual([]);

        await form(page, locale).submit.click();
        await expect(form(page, locale).name).toHaveAttribute('aria-invalid', 'true');
        const invalid = await new AxeBuilder({ page }).withTags(tags).analyze();
        expect(summarize(invalid.violations)).toEqual([]);
      });
    }

    test('no horizontal scroll at 360px and touch targets are at least 44px', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(contactPath[locale]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const f = form(page, locale);
      for (const control of [f.name, f.email, f.company, f.phoneCountry, f.phone, f.businessType, f.monthlyVolume, f.submit]) {
        const box = await control.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }
      // Checkbox rows: the label row is the touch target.
      for (const box of [f.consentPrivacy, f.consentMarketing]) {
        const row = box.locator('xpath=ancestor::div[contains(@class,"min-h-11")][1]');
        expect((await row.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
      }
    });
  });
}
