import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { Storage } from "@/src/storage";

export default function Index() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    Storage.isOnboardingDone().then((done) => {
      setTarget(done ? "/home" : "/onboarding/01-problem");
    });
  }, []);

  if (!target) return null;
  return <Redirect href={target as any} />;
}
