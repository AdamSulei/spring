import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import heCommon from "@/locales/he/common.json";
import heKanban from "@/locales/he/kanban.json";
import heFeatures from "@/locales/he/features.json";
import heMindmap from "@/locales/he/mindmap.json";
import hePrd from "@/locales/he/prd.json";
import heAuth from "@/locales/he/auth.json";
import heErrors from "@/locales/he/errors.json";
import heSettings from "@/locales/he/settings.json";

const resources = {
  he: {
    common: heCommon,
    kanban: heKanban,
    features: heFeatures,
    mindmap: heMindmap,
    prd: hePrd,
    auth: heAuth,
    errors: heErrors,
    settings: heSettings,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: "he",
    fallbackLng: "he",
    defaultNS: "common",
    ns: ["common", "kanban", "features", "mindmap", "prd", "auth", "errors", "settings"],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

export default i18n;
