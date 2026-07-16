import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, PurchasesPackage } from "react-native-purchases";

const IOS_API_KEY = "test_JxfMMgEdfnzhtqCsnbbfosAxbvo";

let _initialized = false;

export function initRevenueCat() {
  if (_initialized) return;
  _initialized = true;
  Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
  if (Platform.OS === "ios") {
    try {
      Purchases.configure({ apiKey: IOS_API_KEY });
    } catch (e) {
      console.error("RevenueCat configure failed:", e);
    }
  }
}

export async function getAnnualPackage(): Promise<PurchasesPackage | null> {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current?.annual ?? null;
  } catch (e) {
    console.error("RevenueCat getOfferings error:", e);
    return null;
  }
}

export async function purchasePackage(pkg: PurchasesPackage): Promise<boolean> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return typeof customerInfo.entitlements.active["premium"] !== "undefined";
  } catch (e: any) {
    if (!e.userCancelled) console.error("Purchase error:", e);
    return false;
  }
}

export async function restorePurchases(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return typeof customerInfo.entitlements.active["premium"] !== "undefined";
  } catch (e) {
    console.error("Restore error:", e);
    return false;
  }
}

export async function checkPremium(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return typeof customerInfo.entitlements.active["premium"] !== "undefined";
  } catch (e) {
    return false;
  }
}
