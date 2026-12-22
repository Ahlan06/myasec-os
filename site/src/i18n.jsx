import { createContext, useContext, useEffect, useMemo, useState } from "react";

// Same convention as the applications of the OS: t("English", "Français").
const Language = createContext(null);
export const useLanguage = () => useContext(Language);
export const useT = () => useLanguage().t;

const saved = () => {
  try { return localStorage.getItem("language") === "fr" ? "fr" : "en"; } catch { return "en"; }
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(saved);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("language", lang); } catch { /* Private browsing: the choice lasts for this visit. */ }
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t: (en, fr) => (lang === "fr" ? fr : en) }), [lang]);
  return <Language.Provider value={value}>{children}</Language.Provider>;
}

export function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div className="language" role="group" aria-label={t("Language", "Langue")}>
      {[["en", "English"], ["fr", "Français"]].map(([key, name]) => (
        <button key={key} lang={key} title={name} aria-label={name} aria-pressed={key === lang} onClick={() => setLang(key)}>{key.toUpperCase()}</button>
      ))}
    </div>
  );
}
