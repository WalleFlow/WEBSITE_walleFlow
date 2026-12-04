import { cn } from '@/lib/cn';

/**
 * Settlement-time claims are always hedged ("typically within minutes") and carry a footnote
 * (CLAUDE.md, rule 4). The claim is detected in the content, so the asterisk never has to be
 * typed into the editable text (it would leak into metadata and llms.txt).
 */
const SETTLEMENT_CLAIM = /(within minutes|en minutos)([.,;:]?)/i;

export function hasSettlementClaim(text: string | null | undefined): boolean {
  return Boolean(text && SETTLEMENT_CLAIM.test(text));
}

/** Renders `text`, adding the footnote asterisk right after a settlement-time claim. */
export function SettlementText({ text }: { text: string }) {
  const match = SETTLEMENT_CLAIM.exec(text);
  if (!match) return <>{text}</>;
  const end = match.index + match[0].length;
  return (
    <>
      {text.slice(0, end)}
      <sup className="ml-0.5 text-[0.6em]" aria-hidden="true">
        *
      </sup>
      {text.slice(end)}
    </>
  );
}

/** The footnote the asterisk points to. Render it once per page that makes the claim. */
export function SettlementFootnote({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn('text-small text-fg-muted', className)}>
      <span aria-hidden="true">* </span>
      {text}
    </p>
  );
}
