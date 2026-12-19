import { Check, Landmark, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { WaitRaceLabel, type WaitRow } from './WaitRaceLabel';

interface WaitRaceProps {
  traditional: WaitRow;
  walle: WaitRow;
  /** The settlement-time footnote the asterisk in `walle.value` points to. */
  footnote: string;
  /** Surface the race sits on: forest (Home, docs/02-diseno.md "Revisión v3") or cream. */
  tone?: 'on-forest' | 'on-cream';
  className?: string;
}

const CELLS = [1, 2, 3, 4, 5] as const;

/**
 * "The race" (docs/02, Revisión v2): two lanes played in a loop while in view. In the traditional
 * lane a drop hops slowly across five day cells, ticking them one by one, to a plain bank-account
 * end cap; in the Walle lane the drop runs the whole lane at once and the wallet flashes gold.
 * Illustrative only: no scale and no figures beyond the content's own labels and values, which
 * stay as text. The lanes are decorative; the server renders the final state (cells ticked).
 */
export function WaitRace({ traditional, walle, footnote, tone = 'on-forest', className }: WaitRaceProps) {
  const t = useTranslations('diagram.race');

  return (
    <div data-rise="" data-race-tone={tone} className={cn('wait-race', className)}>
      <ul data-scene="">
        <li className="border-t border-hairline pt-5 pb-7">
          <WaitRaceLabel row={traditional} />
          <div aria-hidden="true" data-race-lane="slow" className="race-lane">
            <span className="race-track" />
            <span data-race-fill="" className="race-fill race-fill-slow" />
            <span className="race-start" />
            {CELLS.map((cell) => (
              <span
                key={cell}
                data-race-cell={cell}
                className="race-cell"
                style={{ '--cell': cell } as React.CSSProperties}
              >
                <span data-race-tick="" className="race-tick">
                  <Check strokeWidth={2.25} className="size-3.5" />
                </span>
              </span>
            ))}
            <span data-race-drop="" className="race-drop drop" />
            <span className="race-cap">
              <span data-race-cap="" className="race-cap-icon race-cap-bank">
                <Landmark strokeWidth={1.5} className="size-5" />
              </span>
              <span className="race-cap-label">{t('bank')}</span>
            </span>
          </div>
        </li>
        <li className="border-t border-hairline pt-5 pb-7">
          <WaitRaceLabel row={walle} />
          <div aria-hidden="true" data-race-lane="fast" className="race-lane">
            <span className="race-track" />
            <span data-race-fill="" className="race-fill race-fill-fast" />
            <span className="race-start" />
            <span data-race-drop="" className="race-drop drop" />
            <span className="race-cap">
              <span data-race-cap="" className="race-cap-icon race-cap-wallet">
                <span data-race-flash="" className="race-flash" />
                <Wallet strokeWidth={1.5} className="size-5" />
              </span>
              <span className="race-cap-label">{t('wallet')}</span>
            </span>
          </div>
        </li>
      </ul>
      <p className="border-t border-hairline pt-5 text-small text-fg-muted">
        <span aria-hidden="true">* </span>
        {footnote}
      </p>
    </div>
  );
}
