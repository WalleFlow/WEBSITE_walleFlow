import { useTranslations } from 'next-intl';
import { MotionToggle } from '@/components/motion/MotionToggle';

interface MotionControlProps {
  /** Shows the label next to the icon (footer). Icon-only otherwise (hero scene). */
  withLabel?: boolean;
  className?: string;
}

/** Server wrapper of the pause control: reads its two labels and hands them to the client island. */
export function MotionControl({ withLabel, className }: MotionControlProps) {
  const t = useTranslations('common.motion');
  return (
    <MotionToggle
      pauseLabel={t('pause')}
      playLabel={t('play')}
      withLabel={withLabel}
      className={className}
    />
  );
}
