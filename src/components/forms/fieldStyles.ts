/*
 * Form control styles (docs/02: 56px fields, radius 14, white on cream, label always visible).
 * Invalid state = ink border + icon + text, never colour alone. Focus = 2px forest outline.
 */

export const controlClass =
  'block w-full rounded-field border border-[color-mix(in_oklab,var(--color-forest)_20%,transparent)] bg-white ' +
  'text-body text-ink shadow-[inset_0_1px_2px_color-mix(in_oklab,var(--color-forest)_7%,transparent)] ' +
  'transition-[border-color,box-shadow] duration-200 ease-(--ease-ios) ' +
  'hover:border-[color-mix(in_oklab,var(--color-forest)_38%,transparent)] ' +
  'focus-visible:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ' +
  'aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_1px_var(--color-ink)]';

/** Label typography without spacing (a fieldset legend spaces its content from below). */
export const labelTextClass = 'block text-ui font-bold text-ink';

export const labelClass = `mb-2.5 ${labelTextClass}`;
