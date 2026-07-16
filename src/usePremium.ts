import { useCallback, useEffect, useState } from "react";
import { enforceFreeLimit } from "./premiumGuard";
import { checkPremium } from "./revenue";
import { Storage } from "./storage";

export function usePremium() {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  const check = useCallback(async () => {
    const local = await Storage.isPremium();
    if (local) {
      if (__DEV__) {
        // En desarrollo confiamos en el storage local sin consultar RC
        setIsPremium(true);
      } else {
        const rc = await checkPremium();
        if (!rc) {
          await Storage.setPremium(false);
          await enforceFreeLimit();
          setIsPremium(false);
        } else {
          setIsPremium(true);
        }
      }
    } else {
      await enforceFreeLimit();
      setIsPremium(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  return { isPremium, loading, refresh: check };
}
