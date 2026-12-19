'use client';

import { useCallback, useState, type ReactNode } from 'react';

export interface WaysStageItem {
  key: string;
  title: string;
  body: string;
  /** The animated piece of this way (server-rendered, decorative). */
  piece: ReactNode;
}

interface WaysStageProps {
  items: readonly WaysStageItem[];
  /** Prefix of the item heading ids. */
  idPrefix: string;
}

/**
 * The three ways to get paid. Phones and tablets: three stacked blocks, each with its piece above
 * its text, each piece playing only while in view. From 1024px (with scripting) the list holds the
 * left and one big stage on the right shows the active way's piece; the list advances by itself
 * (a progress line under the active item, paused on hover or focus and off screen) until the
 * visitor picks a way, which stops the auto-advance. With reduced motion the progress line has
 * no animation, so it never advances.
 *
 * Every title and body stays visible in the list, so the stage (decorative) never hides content;
 * the selectors are toggle buttons (`aria-pressed`) named by their title.
 */
export function WaysStage({ items, idPrefix }: WaysStageProps) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  const advance = useCallback(() => {
    setActive((current) => (current + 1) % items.length);
  }, [items.length]);

  const select = (index: number) => {
    setAuto(false);
    setActive(index);
  };

  return (
    <div data-ways="" data-scene="" data-ways-auto={auto ? '' : undefined} className="ways">
      <ol className="ways-list">
        {items.map((item, index) => {
          const isActive = index === active;
          const titleId = `${idPrefix}-${item.key}`;
          return (
            <li
              key={item.key}
              data-way={item.key}
              data-active={isActive ? '' : undefined}
              className="ways-item"
            >
              <div data-scene="" className="ways-piece">
                {/* A white surface tile: the pieces were drawn for a light surface. */}
                <div
                  data-rise=""
                  data-rise-from="scale"
                  data-surface="white"
                  data-surface-tile=""
                  className="surface-tile ways-stage"
                >
                  {item.piece}
                </div>
              </div>
              <div className="ways-text" style={{ gridRowStart: index + 1 }}>
                <h3 id={titleId} className="ways-title text-h3">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-[40ch] text-fg-muted">{item.body}</p>
                <button
                  type="button"
                  className="ways-select"
                  aria-pressed={isActive}
                  aria-labelledby={titleId}
                  onClick={() => select(index)}
                />
                <span aria-hidden="true" className="ways-progress">
                  <span
                    className="ways-bar"
                    onAnimationEnd={(event) => {
                      if (event.animationName === 'ways-progress' && auto) advance();
                    }}
                  />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
