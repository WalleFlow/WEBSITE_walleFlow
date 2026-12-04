/**
 * The current: a 1px rule from the Pay button (once the checkout has receded) through the
 * USD → USDC capsule into the business wallet. Coordinates are in stage units (the stage is
 * 100 × 120 and 1 unit = 1cqw), so the SVG maps 1:1 onto the stage.
 */
export const CURRENT_PATH = 'M36 54.5 V59 Q36 64 41 64 H75 Q80 64 80 69 V74';

interface SceneCurrentProps {
  /** line: the rule, behind the pieces. drop: the travelling drop and its gold landing, on top. */
  layer: 'line' | 'drop';
}

export function SceneCurrent({ layer }: SceneCurrentProps) {
  if (layer === 'line') {
    return (
      <svg className="ps-current" viewBox="0 0 100 120" fill="none">
        <path d={CURRENT_PATH} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  return (
    <svg className="ps-drops" viewBox="0 0 100 120" fill="none">
      <g className="ps-drop">
        <path className="ps-drop-halo" d={CURRENT_PATH} pathLength={100} />
        <path className="ps-drop-core" d={CURRENT_PATH} pathLength={100} />
      </g>
      <g className="ps-gold">
        <circle className="ps-gold-halo" cx="80" cy="74" r="3.6" />
        <circle className="ps-gold-core" cx="80" cy="74" r="1.7" />
      </g>
    </svg>
  );
}
