import * as Sharing from "expo-sharing";
import React from "react";
import ViewShot from "react-native-view-shot";
import { t } from "./i18n";

export async function captureAndShare(
  ref: React.RefObject<ViewShot | null>,
  onStart?: () => void,
  onEnd?: () => void,
): Promise<boolean> {
  try {
    onStart?.();
    const uri = await ref.current?.capture?.();
    if (!uri) return false;
    await Sharing.shareAsync(uri, {
      mimeType: "image/png",
      dialogTitle: t("share.title") as string,
    });
    return true;
  } catch (error) {
    console.error("Share error:", error);
    return false;
  } finally {
    onEnd?.();
  }
}
