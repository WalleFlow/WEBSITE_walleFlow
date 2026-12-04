/** Masked card digits drawn as dots (never digits, never a card network mark). */
export function CardDots() {
  return (
    <span aria-hidden="true" className="ml-auto flex items-center gap-2.5">
      {[0, 1].map((group) => (
        <span key={group} className="flex gap-[3px]">
          {[0, 1, 2, 3].map((dot) => (
            <span key={dot} className="size-[5px] rounded-full bg-current" />
          ))}
        </span>
      ))}
    </span>
  );
}
