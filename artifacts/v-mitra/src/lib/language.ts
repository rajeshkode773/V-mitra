import { create } from "zustand";

export const languages = [
  { code: "en", name: "English", locale: "en-IN" },
  { code: "hi", name: "हिंदी (Hindi)", locale: "hi-IN" },
  { code: "te", name: "తెలుగు (Telugu)", locale: "te-IN" },
  { code: "ta", name: "தமிழ் (Tamil)", locale: "ta-IN" },
  { code: "kn", name: "ಕನ್ನಡ (Kannada)", locale: "kn-IN" },
  { code: "ml", name: "മലയാളం (Malayalam)", locale: "ml-IN" },
  { code: "bn", name: "বাংলা (Bengali)", locale: "bn-IN" },
  { code: "mr", name: "मराठी (Marathi)", locale: "mr-IN" },
  { code: "gu", name: "ગુજરાતી (Gujarati)", locale: "gu-IN" },
  { code: "pa", name: "ਪੰਜਾਬી (Punjabi)", locale: "pa-IN" },
];

interface LanguageState {
  language: string;
  setLanguage: (lang: string) => void;
  getLocale: () => string;
}

export const useLanguage = create<LanguageState>((set, get) => ({
  language: "en",
  setLanguage: (lang) => set({ language: lang }),
  getLocale: () => {
    const lang = get().language;
    return languages.find((l) => l.code === lang)?.locale || "en-IN";
  },
}));
