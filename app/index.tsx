import { Storage } from "@/src/storage";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";

export default function Index() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    Storage.isOnboardingDone().then((done) => {
      setTarget(done ? "/home" : "/onboarding/00-splash");
    });
  }, []);

  if (!target) return null;
  return <Redirect href={target as any} />;
}
