'use client';

import { useEffect } from 'react';
import { track } from '@/lib/tracking/track';

/**
 * Sends `view_solution` once per page view of a vertical (docs/05). Mount it anywhere in a
 * vertical page: `<TrackViewSolution vertical="rentals" />`. Renders nothing; buffered until the
 * visitor decides, dropped if the choice does not allow it.
 */
export function TrackViewSolution({ vertical }: { vertical: string }) {
  useEffect(() => {
    track('view_solution', { vertical });
  }, [vertical]);
  return null;
}
