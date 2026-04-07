import { useEffect, useState } from 'react';
import { enforceFreeLimit } from './premiumGuard';
import { checkPremium } from './revenue';
import { Storage } from './storage';

export function usePremium() {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      const local = await Storage.isPremium();
      if (local) {
        // Verifica con RevenueCat que sigue siendo premium
        const rc = await checkPremium();
        if (!rc) {
          // Perdió el premium — corrige datos
          await Storage.setPremium(false);
          await enforceFreeLimit();
          setIsPremium(false);
        } else {
          setIsPremium(true);
        }
      } else {
        await enforceFreeLimit();
        setIsPremium(false);
      }
      setLoading(false);
    }
    check();
  }, []);

  return { isPremium, loading };
}
