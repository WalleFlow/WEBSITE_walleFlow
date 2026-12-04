import type { CSSProperties } from 'react';

interface SceneBalanceProps {
  /** The sample balance from the messages, e.g. "232.80". */
  value: string;
}

/**
 * An odometer: every digit is a 0–9 strip (drawn by CSS) that rolls up to the digit of `value`.
 * The real characters stay in the DOM (transparent) so the width and the text are the message's;
 * the un-animated strip already sits on the final digit.
 */
export function SceneBalance({ value }: SceneBalanceProps) {
  let digit = 0;
  return (
    <span className="ps-roll">
      {Array.from(value).map((char, index) => {
        if (!/[0-9]/.test(char)) return <span key={index}>{char}</span>;
        const style = { '--d': Number(char), '--k': digit++ } as CSSProperties;
        return (
          <span key={index} className="ps-digit" style={style}>
            {char}
          </span>
        );
      })}
    </span>
  );
}
