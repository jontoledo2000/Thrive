import { getLocales } from "expo-localization";
import { I18n } from "i18n-js/dist/require";
import en from "../locales/en.json";
import es from "../locales/es.json";

const i18n = new I18n({ es, en });
i18n.locale = getLocales()[0]?.languageCode ?? "es";
i18n.enableFallback = true;
i18n.defaultLocale = "es";

export default i18n;
export const t = (key: string, options?: object) => i18n.t(key, options);
