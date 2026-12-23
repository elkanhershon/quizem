// Shared hook: is holiday mode (seasonal cat) on for this device?
// The in-app toggle (Statistics page) overrides the published default.

import { useEffect, useState } from 'react';
import { fetchSettings, getSeasonalOverride, SEASONAL_EVENT } from './settings';

export function useSeasonal(): boolean {
  const [published, setPublished] = useState(false);
  const [override, setOverride] = useState<boolean | null>(() => getSeasonalOverride());

  useEffect(() => {
    let live = true;
    fetchSettings().then((s) => { if (live) setPublished(!!s.seasonal); });
    const onChange = () => setOverride(getSeasonalOverride());
    window.addEventListener(SEASONAL_EVENT, onChange);
    return () => {
      live = false;
      window.removeEventListener(SEASONAL_EVENT, onChange);
    };
  }, []);

  return override ?? published;
}
