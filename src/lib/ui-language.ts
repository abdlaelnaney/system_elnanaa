"use client";

import { useSyncExternalStore } from "react";

export type UiLanguage = "ar" | "en";

const LANGUAGE_EVENT = "elnanaa:language-change";

function getLanguageSnapshot(): UiLanguage {
  if (typeof window === "undefined") return "ar";
  try {
    return window.localStorage.getItem("elnanaa-language") === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

function subscribeToLanguage(onChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(LANGUAGE_EVENT, onChange);
  return () => window.removeEventListener(LANGUAGE_EVENT, onChange);
}

export function useUiLanguage(): UiLanguage {
  return useSyncExternalStore(subscribeToLanguage, getLanguageSnapshot, () => "ar");
}

export function setUiLanguage(language: UiLanguage) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("elnanaa-language", language);
  } catch {
    // Language still applies for the current page view.
  }
  document.documentElement.lang = language;
  document.documentElement.dir = language === "en" ? "ltr" : "rtl";
  window.dispatchEvent(new Event(LANGUAGE_EVENT));
}
