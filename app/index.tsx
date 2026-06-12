import { Storage } from "@/src/storage";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";

// Module-level flag so the animated splash is shown only once per app launch.
// Without it, index → /splash → / (index) → /splash would loop forever.
let splashShown = false;

export default function Index() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!splashShown) {
      splashShown = true;
      setTarget("/splash");
      return;
    }
    Storage.isOnboardingDone().then((done) => {
      setTarget(done ? "/home" : "/onboarding/00-splash");
    });
  }, []);

  if (!target) return null;
  return <Redirect href={target as any} />;
}
