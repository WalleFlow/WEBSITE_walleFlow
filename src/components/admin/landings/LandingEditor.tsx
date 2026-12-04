'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { deleteLanding, saveLanding } from '@/app/admin/(protected)/landings/actions';
import { SchemaFields } from '@/components/admin/SchemaFields';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { landingFormSchema, landingLocaleSchema, landingSharedSchema, type LandingFormInput } from '@/lib/admin/landings';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { describeSchema } from '@/lib/admin/schema-describe';

const { landings, common } = adminMessages;

export function LandingEditor({ initial, origin }: { initial: LandingFormInput; origin: string }) {
  const router = useRouter();
  const sharedNode = useMemo(() => describeSchema(landingSharedSchema), []);
  const localeNode = useMemo(() => describeSchema(landingLocaleSchema), []);
  const [shared, setShared] = useState<Record<string, unknown>>(initial.shared);
  const [localized, setLocalized] = useState<Record<string, unknown>>({ en: initial.en, es: initial.es });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setFeedback(null);
    const payload = { translationKey: initial.translationKey, shared, en: localized.en, es: localized.es };
    const parsed = landingFormSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const [head, ...rest] = issue.path;
        next[head === 'shared' ? `value.${rest.join('.')}` : `${String(head)}.${rest.join('.')}`] = issue.code;
      }
      setErrors(next);
      setFeedback({ tone: 'warning', text: landings.invalid });
      return;
    }
    setErrors({});
    setBusy(true);
    const result = await saveLanding(parsed.data);
    setBusy(false);
    if (result.ok) {
      setFeedback({ tone: 'success', text: landings.saved });
      if (!initial.translationKey) router.replace(`/admin/landings/${result.data.translationKey}`);
      else router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  const testUrl = (locale: 'en' | 'es') => {
    const slug = (localized[locale] as { slug?: string } | undefined)?.slug;
    if (!slug) return null;
    const base = locale === 'en' ? `/lp/${slug}` : `/es/lp/${slug}`;
    return `${origin}${base}?utm_source=test&utm_medium=cpc&utm_campaign=${encodeURIComponent(slug)}`;
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader title={landings.sharedCard} />
        <CardBody>
          <SchemaFields
            node={sharedNode}
            columns={[{ key: 'value', label: '' }]}
            values={{ value: shared }}
            errors={errors}
            idPrefix="landing-shared"
            onChange={(next) => setShared(next.value as Record<string, unknown>)}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={landings.localizedCard} description={landings.localizedHint} />
        <CardBody>
          <div className="mb-3 hidden grid-cols-2 gap-3 md:grid" aria-hidden>
            <span className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{common.english}</span>
            <span className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{common.spanish}</span>
          </div>
          <SchemaFields
            node={localeNode}
            columns={[
              { key: 'en', label: common.en },
              { key: 'es', label: common.es },
            ]}
            values={localized}
            errors={errors}
            idPrefix="landing-loc"
            onChange={setLocalized}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={landings.testUrls} description={landings.testUrlsHint} />
        <CardBody className="flex flex-col gap-2">
          {(['en', 'es'] as const).map((locale) => {
            const url = testUrl(locale);
            return url ? (
              <code key={locale} className="block rounded-[8px] bg-mist px-3 py-2 text-[0.8125rem] break-all select-all">
                {url}
              </code>
            ) : null;
          })}
        </CardBody>
      </Card>
      {feedback ? (
        <Alert tone={feedback.tone} live>
          {feedback.text}
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} disabled={busy}>
          {busy ? common.saving : common.save}
        </Button>
        {initial.translationKey ? (
          <div className="ml-auto">
            <ConfirmButton
              label={landings.delete}
              title={landings.deleteTitle}
              description={landings.deleteBody}
              confirmLabel={common.delete}
              cancelLabel={common.cancel}
              onConfirm={async () => {
                const result = await deleteLanding({ translationKey: initial.translationKey });
                if (result.ok) router.replace('/admin/landings');
                else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
