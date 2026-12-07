'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import type { z } from 'zod';
import { JumpNav } from '@/components/admin/JumpNav';
import { SchemaFields } from '@/components/admin/SchemaFields';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import type { ActionResult } from '@/lib/admin/action';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { describeSchema, type FieldNode } from '@/lib/admin/schema-describe';

const { common } = adminMessages;

export interface CardSpec {
  /** Top-level keys of the schema shown in this card. */
  keys: string[];
  title: string;
  description?: ReactNode;
}

/**
 * Single-language form generated from a zod object schema, split into cards by top-level
 * keys. Validates on the client with the same schema the Server Action uses.
 */
export function SchemaCardForm<S extends z.ZodType>({
  schema,
  initial,
  cards,
  hints,
  onSave,
  savedText,
  invalidText,
  idPrefix,
}: {
  schema: S;
  initial: Record<string, unknown>;
  cards: CardSpec[];
  hints?: Record<string, string>;
  onSave: (value: unknown) => Promise<ActionResult<unknown>>;
  savedText: string;
  invalidText: string;
  idPrefix: string;
}) {
  const router = useRouter();
  const node = useMemo(() => describeSchema(schema), [schema]);
  const [value, setValue] = useState<Record<string, unknown>>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const sub = (keys: string[]): FieldNode =>
    node.kind === 'object' ? { kind: 'object', fields: node.fields.filter(([key]) => keys.includes(key)) } : node;

  async function save() {
    setFeedback(null);
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[`value.${issue.path.join('.')}`] = issue.code;
      setErrors(next);
      setFeedback({ tone: 'warning', text: invalidText });
      return;
    }
    setErrors({});
    setBusy(true);
    const result = await onSave(parsed.data);
    setBusy(false);
    if (result.ok) {
      setFeedback({ tone: 'success', text: savedText });
      router.refresh();
    } else {
      if (result.fields) setErrors(Object.fromEntries(Object.entries(result.fields).map(([k, v]) => [`value.${k}`, v])));
      setFeedback({ tone: 'warning', text: errorMessage(result.error) });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {cards.length >= 3 ? (
        <JumpNav
          label={common.jumpTo}
          items={cards.map((card, index) => ({ id: `${idPrefix}-card-${index}`, label: card.title }))}
        />
      ) : null}
      {cards.map((card, index) => (
        <Card key={card.title} id={`${idPrefix}-card-${index}`} className="scroll-mt-6">
          <CardHeader title={card.title} description={card.description} />
          <CardBody>
            <SchemaFields
              node={sub(card.keys)}
              columns={[{ key: 'value', label: '' }]}
              values={{ value }}
              errors={errors}
              hints={hints}
              idPrefix={`${idPrefix}-${card.keys.join('-')}`}
              onChange={(next) => setValue(next.value as Record<string, unknown>)}
            />
          </CardBody>
        </Card>
      ))}
      {feedback ? (
        <Alert tone={feedback.tone} live>
          {feedback.text}
        </Alert>
      ) : null}
      <div className="sticky bottom-0 -mx-1 flex gap-2 bg-cream/90 px-1 py-3 backdrop-blur-[2px]">
        <Button onClick={save} disabled={busy}>
          {busy ? common.saving : common.save}
        </Button>
      </div>
    </div>
  );
}
