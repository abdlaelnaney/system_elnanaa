"use client";

import { KeyRound, ShieldCheck } from "lucide-react";

export default function SettingsPanel() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start gap-3 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
          <KeyRound size={20} />
        </span>
        <div>
          <h2 className="text-sm font-black sm:text-base">إعدادات الأمان</h2>
          <p className="mt-0.5 text-[11px] leading-5 text-bone/45">
            بيانات الدخول المعتمدة للمدرب ثابتة ومحمية.
          </p>
        </div>
      </div>
      <div className="space-y-3 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:p-6">
        <div>
          <span className="mb-1 block text-[11px] font-bold text-bone/50">البريد الإلكتروني المعتمد</span>
          <div dir="ltr" className="rounded-xl border border-white/10 bg-coal-950/50 px-4 py-3 text-left text-sm font-bold text-bone">
            abdlaelnaney62@gmail.com
          </div>
        </div>
        <div>
          <span className="mb-1 block text-[11px] font-bold text-bone/50">كلمة المرور المعتمدة</span>
          <div dir="ltr" className="flex items-center gap-2 rounded-xl border border-white/10 bg-coal-950/50 px-4 py-3 text-left text-sm font-bold text-bone">
            <ShieldCheck size={15} className="text-gold-300" />
            Ab3456789
          </div>
        </div>
      </div>
    </div>
  );
}
