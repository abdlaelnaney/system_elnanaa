"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setUiLanguage, useUiLanguage } from "@/lib/ui-language";

export default function LanguageSync() {
  const pathname = usePathname();
  const language = useUiLanguage();

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "en" ? "ltr" : "rtl";
  }, [language]);

  function toggleLanguage() {
    setUiLanguage(language === "en" ? "ar" : "en");
  }

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="fixed bottom-4 left-4 z-[90] rounded-full border border-gold-500/40 bg-coal-950/95 px-3 py-2 text-[10px] font-black text-bone shadow-lg backdrop-blur-xl"
      aria-label={language === "en" ? "Switch to Arabic" : "Switch to English"}
      title={language === "en" ? "Switch to Arabic" : "Switch to English"}
    >
      {language === "en" ? "EN / AR" : "AR / EN"}
    </button>
  );
}
