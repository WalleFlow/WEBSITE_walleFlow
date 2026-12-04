import { LogoMark } from '@/components/site/LogoMark';
import { Wordmark } from '@/components/site/graphics/Wordmark';

/** The letters after the mark. A brand constant, not copy: the admin is not localised. */
const LOGOTYPE_TAIL = 'alle';

/** The Walle "W" mark (brand/logo), drawn in the current text colour. */
export function AdminLogo({ className }: { className?: string }) {
  return <LogoMark className={className} />;
}

/** The site lockup (mark as the initial + "alle", Lato 900 lowercase) + panel suffix. */
export function AdminWordmark({ suffix, className }: { suffix: string; className?: string }) {
  return (
    <span className={['inline-flex items-baseline gap-2', className].filter(Boolean).join(' ')}>
      <span className="sr-only">Walle</span>
      <Wordmark tail={LOGOTYPE_TAIL} className="text-[1.5rem]" />
      <span className="text-[0.75rem] font-bold tracking-[0.04em] opacity-85">{suffix}</span>
    </span>
  );
}
