import AsyncStorage from "@react-native-async-storage/async-storage";
import * as StoreReview from "expo-store-review";
import { track } from "./analytics";

const REVIEW_REQUESTED_KEY = "review_requested";
const REVIEW_STREAK_THRESHOLD = 3;

export async function maybeRequestReview(streak: number): Promise<void> {
  if (streak < REVIEW_STREAK_THRESHOLD) return;

  const alreadyRequested = await AsyncStorage.getItem(REVIEW_REQUESTED_KEY);
  if (alreadyRequested) return;

  const isAvailable = await StoreReview.isAvailableAsync();
  if (!isAvailable) return;

  await AsyncStorage.setItem(REVIEW_REQUESTED_KEY, "true");
  track("review_requested", { streak });
  await StoreReview.requestReview();
}
