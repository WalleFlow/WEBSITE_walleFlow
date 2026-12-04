import { W_MARK_STROKES, W_MARK_TRANSFORM, W_MARK_VIEWBOX } from './graphics/wMark';

interface LogoMarkProps {
  className?: string;
}

/** The Walle "W" mark (brand/logo/walle-logo-blanco.svg), drawn in the current text colour. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox={W_MARK_VIEWBOX}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g transform={W_MARK_TRANSFORM}>
        {W_MARK_STROKES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
