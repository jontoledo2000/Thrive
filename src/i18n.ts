import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { I18n } from "i18n-js/dist/require";
import enCommon from "../locales/en/common.json";
import esCommon from "../locales/es/common.json";

const i18n = new I18n({ es: esCommon, en: enCommon });
i18n.locale = getLocales()[0]?.languageCode ?? "es";
i18n.enableFallback = true;
i18n.defaultLocale = "es";

// Override with user's saved language preference if set (skip during SSR/web build)
if (typeof window !== "undefined") {
  AsyncStorage.getItem("app_language").then((lang) => {
    if (lang) i18n.locale = lang;
  });
}

export default i18n;
export const t = (key: string, options?: object) => i18n.t(key, options);
