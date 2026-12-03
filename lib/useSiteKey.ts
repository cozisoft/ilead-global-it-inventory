'use client';
import { useEffect, useState } from 'react';

export function useSiteKey() {
  const [state, setState] = useState<{ loading: boolean; siteKey: string | null }>({ loading: true, siteKey: null });
  useEffect(() => {
    let alive = true;
    fetch('/api/captcha-config', { cache: 'no-store' })
      .then(r => r.json())
      .then(j => { if (alive) setState({ loading: false, siteKey: typeof j.siteKey === 'string' && j.siteKey ? j.siteKey : null }); })
      .catch(() => { if (alive) setState({ loading: false, siteKey: null }); });
    return () => { alive = false; };
  }, []);
  return state;
}