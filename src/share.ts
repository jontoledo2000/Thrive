import * as Sharing from "expo-sharing";
import React from "react";
import ViewShot from "react-native-view-shot";
import { t } from "./i18n";

export async function captureAndShare(
  ref: React.RefObject<ViewShot | null>,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<void> {
  try {
    onStart?.();
    const uri = await ref.current?.capture?.();
    if (!uri) return;
    await Sharing.shareAsync(uri, {
      mimeType: "image/png",
      dialogTitle: t("share.title") as string,
    });
  } catch (error) {
    console.error("Share error:", error);
  } finally {
    onEnd?.();
  }
}
