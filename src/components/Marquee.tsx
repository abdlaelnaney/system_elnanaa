"use client";

import { Sparkles } from "lucide-react";
import { useUiLanguage } from "@/lib/ui-language";

const ITEMS = [
  "تدريب شخصي أونلاين",
  "أنظمة غذائية مخصصة",
  "متابعة يومية عبر واتساب",
  "تضخيم وبناء عضلات",
  "تخسيس وحرق دهون",
  "إعداد بدني للمبتدئين",
  "تحليل تقارير InBody",
  "استشارات تغذية رياضية",
];

const ITEMS_EN = [
  "Online personal training",
  "Personalized nutrition",
  "Daily WhatsApp support",
  "Muscle building",
  "Fat loss",
  "Beginner-friendly coaching",
  "InBody report review",
  "Sports nutrition guidance",
];

function Row({ hidden, items }: { hidden?: boolean; items: string[] }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {items.map((item) => (
        <span key={item} className="flex items-center gap-7 pl-7">
          <span className="whitespace-nowrap text-sm font-black tracking-wide sm:text-base">
            {item}
          </span>
          <Sparkles size={16} className="shrink-0 opacity-70" />
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  const isEnglish = useUiLanguage() === "en";
  const items = isEnglish ? ITEMS_EN : ITEMS;
  return (
    <section className="relative z-10 -rotate-1 border-y-2 border-coal-950 bg-gradient-to-l from-gold-300 via-gold-400 to-gold-600 py-4 text-coal-950 shadow-[0_20px_60px_-20px_rgba(217,164,65,0.5)]">
      <div dir="ltr" className="flex w-max animate-marquee">
        <Row items={items} />
        <Row items={items} hidden />
      </div>
    </section>
  );
}
