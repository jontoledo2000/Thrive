import { useState, useEffect } from 'react';
import { checkPremium } from './revenue';
import { Storage } from './storage';

export function usePremium() {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      const local = await Storage.isPremium();
      if (local) {
        setIsPremium(true);
        setLoading(false);
        return;
      }
      const rc = await checkPremium();
      if (rc) await Storage.setPremium(true);
      setIsPremium(rc);
      setLoading(false);
    }
    check();
  }, []);

  return { isPremium, loading };
}
