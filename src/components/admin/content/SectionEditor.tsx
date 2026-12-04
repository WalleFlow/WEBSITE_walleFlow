'use client';

import { Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { discardSectionDraft, publishSection, saveSectionDraft } from '@/app/admin/(protected)/contenido/actions';
import { SchemaFields } from '@/components/admin/SchemaFields';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { getSectionSchema, type ContentPage } from '@/content/schema/sections';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { describeSchema } from '@/lib/admin/schema-describe';

const { content, common } = adminMessages;
const columns = [
  { key: 'en', label: common.en },
  { key: 'es', label: common.es },
];

type Feedback = { tone: 'success' | 'warning'; text: string } | null;

export function SectionEditor({
  page,
  section,
  title,
  initial,
  state,
  previewEn,
  previewEs,
}: {
  page: ContentPage;
  section: string;
  title: string;
  initial: Record<string, unknown>;
  state: 'published' | 'draft' | 'default';
  previewEn: string;
  previewEs: string;
}) {
  const router = useRouter();
  const schema = useMemo(() => getSectionSchema(page, section as never), [page, section]);
  const node = useMemo(() => describeSchema(schema), [schema]);
  const [values, setValues] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState<null | 'save' | 'publish'>(null);

  function validate(): boolean {
    const next: Record<string, string> = {};
    for (const locale of ['en', 'es'] as const) {
      const parsed = schema.safeParse(values[locale]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) next[`${locale}.${issue.path.join('.')}`] = issue.code;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function run(kind: 'save' | 'publish') {
    setFeedback(null);
    if (!validate()) {
      setFeedback({ tone: 'warning', text: content.invalid });
      return;
    }
    setBusy(kind);
    const action = kind === 'save' ? saveSectionDraft : publishSection;
    const result = await action({ page, section, en: values.en, es: values.es });
    setBusy(null);
    if (result.ok) {
      setDirty(false);
      setFeedback({ tone: 'success', text: kind === 'save' ? content.draftSaved : content.publishedOk });
      router.refresh();
    } else {
      if (result.fields) setErrors(result.fields);
      setFeedback({ tone: 'warning', text: errorMessage(result.error) });
    }
  }

  const badge =
    dirty ? (
      <Badge tone="gold">{content.unsaved}</Badge>
    ) : state === 'draft' ? (
      <Badge tone="gold">{content.status.draft}</Badge>
    ) : state === 'published' ? (
      <Badge tone="teal">{content.status.published}</Badge>
    ) : (
      <Badge tone="muted">{content.status.default}</Badge>
    );

  return (
    <Card data-section={section} id={`seccion-${section}`} className="scroll-mt-6">
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {title}
            {badge}
          </span>
        }
        actions={
          <>
            <a href={previewEn} target="_blank" rel="noopener" className={buttonClasses('ghost', 'sm')}>
              <Eye aria-hidden className="size-3.5" />
              {content.previewEn}
            </a>
            <a href={previewEs} target="_blank" rel="noopener" className={buttonClasses('ghost', 'sm')}>
              <Eye aria-hidden className="size-3.5" />
              {content.previewEs}
            </a>
          </>
        }
      />
      <CardBody>
        <div className="mb-3 hidden grid-cols-2 gap-3 md:grid" aria-hidden>
          <span className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{common.english}</span>
          <span className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{common.spanish}</span>
        </div>
        <SchemaFields
          node={node}
          columns={columns}
          values={values}
          errors={errors}
          idPrefix={`${page}-${section}`}
          onChange={(next) => {
            setValues(next);
            setDirty(true);
          }}
        />
        {feedback ? (
          <Alert tone={feedback.tone} live className="mt-4">
            {feedback.text}
          </Alert>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-forest/10 pt-4">
          <Button variant="secondary" onClick={() => run('save')} disabled={busy !== null}>
            {busy === 'save' ? common.saving : content.saveDraft}
          </Button>
          <Button onClick={() => run('publish')} disabled={busy !== null}>
            {busy === 'publish' ? content.publishing : content.publish}
          </Button>
          {state === 'draft' && !dirty ? (
            <div className="ml-auto">
              <ConfirmButton
                variant="ghost"
                label={content.discard}
                title={content.discardTitle}
                description={content.discardBody}
                confirmLabel={content.discard}
                cancelLabel={common.cancel}
                onConfirm={async () => {
                  const result = await discardSectionDraft({ page, section });
                  if (result.ok) {
                    setFeedback({ tone: 'success', text: content.discarded });
                    router.refresh();
                    window.location.reload();
                  } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
                }}
              />
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
