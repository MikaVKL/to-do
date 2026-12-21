import { useEffect, useState } from 'react';
import { nowParts } from '@/planner/time';

/** Current date and minute, updated every 30 seconds. */
export function useNow() {
  const [now, setNow] = useState(nowParts());
  useEffect(() => {
    const t = setInterval(() => {
      const n = nowParts();
      setNow((p) => (p.date === n.date && p.minutes === n.minutes ? p : n));
    }, 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}
