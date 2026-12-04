import { Drop } from '../Drop';

/**
 * The travelling drop of the Home (hidden until HomeMotion hands over from the hero
 * choreography). Two tracks on the ledger line, sized by HomeMotion from the landing point to
 * the meeting point: in each, a sticky anchor rests at 30vh while the page scrolls, so the drop
 * stays put on screen with no per-frame JavaScript. The teal trail (2px, centred on the 1px line
 * so it reads from a distance) hangs above its anchor and is clipped at the landing point by its
 * track.
 */
export function JourneyOverlay() {
  return (
    <div data-journey-overlay="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-1">
      <div className="container-site h-full">
        <div className="grid-site h-full">
          <div className="relative col-start-1 md:col-start-2">
            <div data-track="" className="absolute top-0 left-[-0.5px] h-0 w-0.5 overflow-clip">
              <span className="sticky top-[30vh] block h-0">
                <span className="absolute bottom-0 left-0 h-[200vh] w-0.5 bg-teal" />
              </span>
            </div>
            <div data-track="" className="absolute top-0 left-0 h-0 w-0">
              <span data-travel="" className="sticky top-[30vh] block h-0">
                <Drop className="left-[0.5px]" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
