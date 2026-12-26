'use client';

import { useEffect } from 'react';
import { trackPageView } from '@/app/actions/trackPageView';

export default function PageViewTracker() {
  useEffect(() => {
    // Local case-study drafts must not add production analytics.
    if (
      process.env.NODE_ENV === 'development' &&
      /^\/projects(?:\/[^/]+)?\/?$/.test(window.location.pathname)
    )
      return;
    trackPageView();
  }, []);

  return null;
}
