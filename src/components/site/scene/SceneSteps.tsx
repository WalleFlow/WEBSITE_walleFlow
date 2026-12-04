import { useTranslations } from 'next-intl';

const STEPS = ['card', 'checkout', 'conversion', 'settled'] as const;

/**
 * Four progress tracks and the active step's label, driven by the same loop as the stage (shared
 * duration and percentages in hero-scene.css). Static: every track full, "Settled" shown.
 */
export function SceneSteps() {
  const t = useTranslations('scene.steps');
  return (
    <div className="ps-steps">
      <span className="ps-tracks">
        {STEPS.map((step, index) => (
          <span key={step} className="ps-track">
            <span className="ps-track-fill" data-step={index + 1} />
          </span>
        ))}
      </span>
      <span className="ps-step-labels">
        {STEPS.map((step, index) => (
          <span key={step} className="ps-step-label" data-step={index + 1}>
            {t(step)}
          </span>
        ))}
      </span>
    </div>
  );
}
