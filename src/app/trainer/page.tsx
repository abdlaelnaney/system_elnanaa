"use client";

import TrainerDashboard, { TrainerGate } from "@/components/trainer/TrainerDashboard";
import { COACH_PIN_KEY } from "@/lib/image";
import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
function readPin(): string | null {
  try {
    return sessionStorage.getItem(COACH_PIN_KEY);
  } catch {
    return null;
  }
}

/** لوحة المدرب /trainer — بيانات الدخول المعتمدة بالبريد الإلكتروني وكلمة المرور */
export default function TrainerPage() {
  const stored = useSyncExternalStore(subscribe, readPin, () => null);
  const [, refresh] = useState(0);
  const [activePin, setActivePin] = useState<string | null>(null);
  const pin = activePin ?? stored;

  function writePin(value: string | null) {
    try {
      if (value) sessionStorage.setItem(COACH_PIN_KEY, value);
      else {
        sessionStorage.removeItem(COACH_PIN_KEY);
        void fetch("/api/coach/logout", { method: "POST" }).catch(() => undefined);
      }
    } catch { /* تجاهل */ }
    refresh((v) => v + 1);
  }

  if (!pin) {
    return <TrainerGate onSuccess={(p) => { writePin(p); setActivePin(p); }} />;
  }
  return <TrainerDashboard pin={pin} onLogout={() => { writePin(null); setActivePin(null); }} />;
}
