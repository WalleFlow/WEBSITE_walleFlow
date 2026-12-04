import { NotFound } from '@/components/site/NotFound';
import { SiteFrame } from '@/components/site/SiteFrame';

/**
 * Localized 404. Must stay in [locale]/ (not in (site)/) so (site) pages remain static
 * (docs/DECISIONS.md D-008, D-009).
 */
export default function LocaleNotFound() {
  return (
    <SiteFrame>
      <NotFound />
    </SiteFrame>
  );
}
