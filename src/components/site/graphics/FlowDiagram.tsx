import { Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { LogoMark } from '../LogoMark';

interface FlowDiagramProps {
  /** Surface the diagram sits on: forest (Home custody, inner heroes) or cream. */
  tone?: 'on-forest' | 'on-cream';
  className?: string;
}

const DOT_GROUPS = [0, 1, 2, 3] as const;
const DOTS = [0, 1, 2, 3] as const;

/**
 * Where the money goes (docs/02, Revisión v2): customer's card → licensed payment partners →
 * your wallet, joined by a thin current with teal drops travelling along it. The Walle node (the
 * "W" in a dashed circle, captioned as software) sits beside the flow, tied to the card and to the
 * partners by dashed lines (instructions); no drop ever passes through it. Horizontal from 768px,
 * vertical below (it never shrinks a horizontal diagram until it is illegible).
 *
 * One image for assistive technology: `role="img"` with a summary of the flow from messages, so
 * the diagram stands on its own wherever it is placed. The drops are a looping CSS scene; with
 * reduced motion they rest on the line.
 */
export function FlowDiagram({ tone = 'on-forest', className }: FlowDiagramProps) {
  const t = useTranslations('diagram.flow');

  return (
    <div
      role="img"
      aria-label={t('label')}
      data-flow={tone}
      data-scene=""
      className={cn('flow', className)}
    >
      <div className="flow-grid">
        {/* The current: one line from the card to the wallet, under the nodes. */}
        <div className="flow-rail">
          <svg className="flow-rail-svg" aria-hidden="true" focusable="false">
            <g className="flow-rail-h">
              <line x1="0" y1="50%" x2="100%" y2="50%" className="flow-line" />
              <line x1="0" y1="50%" x2="100%" y2="50%" className="flow-halo" />
              <line x1="0" y1="50%" x2="100%" y2="50%" className="flow-dots" />
            </g>
            <g className="flow-rail-v">
              <line x1="50%" y1="0" x2="50%" y2="100%" className="flow-line" />
              <line x1="50%" y1="0" x2="50%" y2="100%" className="flow-halo" />
              <line x1="50%" y1="0" x2="50%" y2="100%" className="flow-dots" />
            </g>
          </svg>
        </div>

        <div className="flow-node [grid-area:card]">
          <span className="flow-object flow-card">
            <span className="flow-chip" />
            <span className="flow-card-dots">
              {DOT_GROUPS.map((group) => (
                <span key={group} className="flex gap-[1.5px]">
                  {DOTS.map((dot) => (
                    <span key={dot} className="size-[2.5px] rounded-full bg-ink" />
                  ))}
                </span>
              ))}
            </span>
          </span>
          <span className="flow-caption">{t('card')}</span>
          <span className="flow-stem" />
        </div>

        <div className="flow-seg [grid-area:seg1]">
          <span className="flow-seg-label">{t('cardFlow')}</span>
        </div>

        <div className="flow-node flow-node-partners [grid-area:partners]">
          <span className="flow-capsule">{t('partners')}</span>
          <span className="flow-stem" />
        </div>

        <div className="flow-seg [grid-area:seg2]">
          <span className="flow-seg-label">{t('settleFlow')}</span>
        </div>

        <div className="flow-node [grid-area:wallet]">
          <span className="flow-object flow-wallet">
            <Wallet strokeWidth={1.5} className="size-5 text-mist" />
            <span className="flow-wallet-line" />
          </span>
          <span className="flow-caption">{t('wallet')}</span>
        </div>

        {/* Walle, beside the flow: dashed instructions to the card and to the partners. */}
        <span className="flow-arm flow-arm-card [grid-area:arm1]" />
        <div className="flow-walle [grid-area:walle]">
          <span className="flow-dash" />
          <span className="flow-walle-mark">
            <LogoMark className="w-6" />
          </span>
          <span className="flow-walle-caption">{t('walle')}</span>
          <span className="flow-dash" />
        </div>
        <span className="flow-arm flow-arm-partners [grid-area:arm2]" />
      </div>

      <div className="flow-legend">
        <span className="flex items-center gap-2">
          <svg
            width="28"
            height="8"
            aria-hidden="true"
            focusable="false"
            className="overflow-visible"
          >
            <line x1="0" y1="4" x2="28" y2="4" className="flow-line" />
            <circle cx="14" cy="4" r="3.5" className="fill-teal" />
          </svg>
          {t('funds')}
        </span>
        <span className="flex items-center gap-2">
          <svg width="28" height="8" aria-hidden="true" focusable="false">
            <line x1="0" y1="4" x2="28" y2="4" className="flow-instruction" />
          </svg>
          {t('instructions')}
        </span>
      </div>
    </div>
  );
}
