import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { SampleTag } from './SampleTag';

interface LedgerRecordProps {
  /** Ledger node labels: Tap, Approved, Converted, Settled. */
  nodes: readonly string[];
  className?: string;
}

/**
 * Step 2 of the journey: the payment record, one ruled row per event. Rows settle as the drop
 * passes their node (data-record-row, driven by HomeMotion); without motion they are all shown.
 */
export function LedgerRecord({ nodes, className }: LedgerRecordProps) {
  const t = useTranslations('mockups');
  const rows = [
    { key: 'approved', label: nodes[1], value: t('recordApprovedValue') },
    { key: 'converted', label: nodes[2], value: t('recordConvertedValue') },
    { key: 'settled', label: nodes[3], value: t('recordSettledValue') },
  ];

  return (
    <div
      aria-hidden="true"
      className={cn(
        'squircle w-full max-w-95 rounded-card border border-[rgb(255_255_255/0.1)] bg-forest-deep p-6 text-mist shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_24px_60px_-30px_rgb(0_0_0/0.6)]',
        className,
      )}
    >
      <div className="flex items-center justify-between pb-5">
        <span className="text-[0.9375rem] font-bold text-white">{t('recordTitle')}</span>
        <SampleTag>{t('sample')}</SampleTag>
      </div>
      <ul>
        {rows.map((row) => (
          <li
            key={row.key}
            data-record-row={row.key}
            className={cn(
              'flex items-center gap-3 border-t border-[rgb(255_255_255/0.1)] py-4 text-[0.9375rem]',
              row.key === 'converted' && 'delay-150',
            )}
          >
            <span className="size-2 shrink-0 rounded-full bg-teal" />
            <span>{row.label}</span>
            <span className="tabular ml-auto font-bold text-white">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
