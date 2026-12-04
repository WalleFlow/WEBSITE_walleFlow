import type { SectionData } from '@/content/schema/sections';

interface OpenBookProps {
  sees: SectionData<'how-it-works', 'sees'>;
}

/**
 * "Two sides of the same payment" as an open book: one wide white panel with a spine down the
 * middle, the customer's page on the left and the merchant's on the right.
 */
export function OpenBook({ sees }: OpenBookProps) {
  const pages = [sees.customer, sees.merchant];
  return (
    <div
      data-surface="white"
      data-rise=""
      className="squircle relative grid rounded-card shadow-[0_1px_0_rgb(255_255_255),0_40px_80px_-56px_color-mix(in_oklab,var(--color-forest)_45%,transparent)] md:grid-cols-2"
    >
      <span aria-hidden="true" className="absolute inset-y-10 left-1/2 hidden w-px bg-hairline md:block" />
      <span aria-hidden="true" className="absolute inset-x-8 top-1/2 h-px bg-hairline md:hidden" />
      {pages.map((page) => (
        <div key={page.label} className="p-[clamp(28px,4.5vw,64px)]">
          <h3 className="text-h3 text-fg-strong">{page.label}</h3>
          <ul className="mt-6">
            {page.items.map((item) => (
              <li key={item} className="border-t border-hairline py-4 text-fg first-letter:uppercase">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
