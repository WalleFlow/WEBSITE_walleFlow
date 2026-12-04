import type { CSSProperties } from 'react';

interface SceneDotsProps {
  /** Dots per group, e.g. [4, 4, 4, 4] for a card number. */
  groups: number[];
  /** Index of the first dot in the typing sequence; when set, the dots fill one after another. */
  typeFrom?: number;
  /** Draw a slash between groups (an expiry date). */
  separator?: boolean;
}

/** Masked digits drawn as dots, optionally "typed" in sequence by the scene loop. */
export function SceneDots({ groups, typeFrom, separator }: SceneDotsProps) {
  let index = typeFrom ?? 0;
  return (
    <span className="ps-dots">
      {groups.map((count, group) => (
        <span key={group} className="ps-dot-group">
          {group > 0 && separator ? <span className="ps-dot-sep" /> : null}
          {Array.from({ length: count }, (_, dot) => {
            const style =
              typeFrom === undefined ? undefined : ({ '--i': index++ } as CSSProperties);
            return (
              <span
                key={dot}
                className="ps-dot"
                data-type={typeFrom === undefined ? undefined : ''}
                style={style}
              />
            );
          })}
        </span>
      ))}
    </span>
  );
}
