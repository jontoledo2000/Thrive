import { Platform } from "react-native";
import Purchases, { PurchasesPackage } from "react-native-purchases";

const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || 'appl_OuGGxADkXOTjOdUvoTccwMdWAID';

let _initialized = false;

export function initRevenueCat() {
  if (_initialized) return;
  _initialized = true;
  if (Platform.OS === "ios") {
    Purchases.configure({ apiKey: IOS_API_KEY });
  }
}

export async function getAnnualPackage(): Promise<PurchasesPackage | null> {
  try {
    const offerings = await Purchases.getOfferings();
    const pkg =
      offerings.current?.availablePackages.find(
        (p) => p.product.identifier === "com.jon.thrive.annual",
      ) ?? offerings.current?.annual ?? null;
    return pkg;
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
