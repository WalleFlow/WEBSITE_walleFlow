'use client';

import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type DragEvent } from 'react';
import { reorderFaqs } from '@/app/admin/(protected)/faqs/actions';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { cn } from '@/lib/cn';

const { faqs, common, fields } = adminMessages;
const routeLabels: Record<string, string> = fields.routes;

export interface FaqListItem {
  key: string;
  sort: number;
  en: string | null;
  es: string | null;
  published: boolean;
  showOnHome: boolean;
  pages: string[];
}

export function FaqList({ items: initial }: { items: FaqListItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    if (item) next.splice(to, 0, item);
    setItems(next);
    setDirty(true);
    setFeedback(null);
  }

  async function save() {
    setBusy(true);
    const result = await reorderFaqs({ keys: items.map((i) => i.key) });
    setBusy(false);
    if (result.ok) {
      setDirty(false);
      setFeedback({ tone: 'success', text: faqs.orderSaved });
      router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  if (items.length === 0) {
    return (
      <Card>
        <p className="px-5 py-10 text-center text-muted">{faqs.empty}</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {dirty || feedback ? (
        <div className="flex flex-wrap items-center gap-3">
          {dirty ? <Alert tone="info" className="flex-1">{faqs.orderDirty}</Alert> : null}
          {feedback ? <Alert tone={feedback.tone} live className="flex-1">{feedback.text}</Alert> : null}
          {dirty ? (
            <Button onClick={save} disabled={busy}>
              {busy ? common.saving : faqs.saveOrder}
            </Button>
          ) : null}
        </div>
      ) : null}
      <Card>
        <ol className="divide-y divide-forest/[0.07]">
          {items.map((item, index) => {
            const where = [item.showOnHome ? faqs.home : null, ...item.pages.map((p) => routeLabels[p] ?? p)].filter(Boolean).join(' · ') || faqs.notShown;
            return (
              <li
                key={item.key}
                draggable
                onDragStart={(e: DragEvent) => {
                  setDragging(index);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(index);
                }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragging !== null) move(dragging, index);
                  setDragging(null);
                  setOver(null);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setOver(null);
                }}
                className={cn('flex items-center gap-3 px-3 py-3 sm:px-4', over === index && dragging !== index && 'admin-drag-over', dragging === index && 'opacity-50')}
              >
                <span className="cursor-grab text-sage" title={faqs.dragHandle} aria-hidden>
                  <GripVertical className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/faqs/${item.key}`} className="font-bold text-forest hover:underline">
                    {item.en ?? item.es}
                  </Link>
                  <p className="truncate text-[0.8125rem] text-muted">{item.es ?? faqs.missingTranslation}</p>
                  <p className="mt-0.5 text-[0.75rem] text-muted">{where}</p>
                </div>
                {!item.en || !item.es ? <Badge tone="gold">{faqs.missingTranslation}</Badge> : null}
                <Badge tone={item.published ? 'teal' : 'muted'}>{item.published ? common.published : common.unpublished}</Badge>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`${common.moveUp}: ${item.en ?? item.es}`}
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-forest/15 bg-white hover:bg-mist disabled:opacity-35"
                  >
                    <ArrowUp aria-hidden className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, index + 1)}
                    disabled={index === items.length - 1}
                    aria-label={`${common.moveDown}: ${item.en ?? item.es}`}
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-forest/15 bg-white hover:bg-mist disabled:opacity-35"
                  >
                    <ArrowDown aria-hidden className="size-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
