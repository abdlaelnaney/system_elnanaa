"use client";

import { BookOpen, ChefHat, Lock, Salad } from "lucide-react";
import { useUiLanguage } from "@/lib/ui-language";
import Reveal from "./Reveal";

/**
 * إشارة وجود "كتاب الوصفات الدايت" بدون أي محتوى —
 * الكتاب مخفي عن الزوار ويُفتح للمشتركين فقط داخل بوابة العميل
 * بعد تفعيل الباقة وتحديد الأهداف من الكابتن.
 */
export default function RecipesTeaser() {
  const isEnglish = useUiLanguage() === "en";
  return (
    <section id="recipes" className="relative overflow-hidden py-20 sm:py-24 lg:py-32">
      <div className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-gold-500/[0.06] blur-[120px]" />

      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs">
            {isEnglish ? "05 — Members-only content" : "05 — محتوى حصري"}
          </span>
          <h2 className="mt-4 text-3xl font-black leading-tight sm:mt-5 sm:text-4xl lg:text-5xl">
            {isEnglish ? <>The <span className="gold-gradient-text">healthy recipe book</span></> : <>كتاب <span className="gold-gradient-text">الوصفات الدايت</span></>}
          </h2>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative mt-9 overflow-hidden rounded-[2rem] border border-white/10 bg-coal-900/60 p-7 sm:p-10">
            {/* تمويه محتوى الكتاب — لا يُعرض أي وصفة للزوار */}
            <div className="pointer-events-none absolute inset-0 select-none overflow-hidden opacity-[0.13]" aria-hidden>
              <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="space-y-2 rounded-2xl border border-white/40 p-4">
                    <div className="h-4 w-2/3 rounded bg-white/60" />
                    <div className="h-3 w-full rounded bg-white/40" />
                    <div className="h-3 w-4/5 rounded bg-white/30" />
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="grid h-16 w-16 place-items-center rounded-2xl border border-gold-500/30 bg-gold-500/10 text-gold-300">
                <BookOpen size={28} />
              </span>

              <h3 className="mt-6 text-xl font-black sm:text-2xl">
                {isEnglish ? "A growing collection of balanced recipes" : "مكتبة وصفات متكاملة تُطوّر باستمرار"}
              </h3>
              <p className="mt-4 max-w-xl text-[13px] leading-8 text-bone/60 sm:text-sm">
                {isEnglish
                  ? <>Explore breakfast, lunch, dinner, snack and healthier dessert ideas with nutrition details. <span className="font-black text-bone/85">The recipe book is available in the client portal</span> after your subscription is active and your coach confirms your daily targets.</>
                  : <>يوجد لدينا <span className="font-black text-gold-300">كتاب وصفات دايت</span> يضم
                    وصفات متنوعة للإفطار والغداء والعشاء والسناكات والحلويات الصحية —
                    مع القيم الغذائية الكاملة لكل وصفة.{" "}
                    <span className="font-black text-bone/85">
                      محتوى الكتاب لا يُعرض للزوار ولا في الصفحة الرئيسية
                    </span>{" "}
                    — يظهر حصرياً داخل بوابة المشترك بعد تفعيل باقته وتحديد الكابتن
                    لسعراته اليومية والماكروز.</>}
              </p>

              <div className="mt-7 grid w-full max-w-lg grid-cols-1 gap-2.5 text-start sm:grid-cols-3">
                {[
                  { icon: Lock, label: isEnglish ? "Client portal access" : "مخفي عن الزوار" },
                  { icon: ChefHat, label: isEnglish ? "Varied healthy recipes" : "وصفات مغذية متنوعة" },
                  { icon: Salad, label: isEnglish ? "Fits your calorie targets" : "مربوطة بسعراتك" },
                ].map((item) => (
                  <div key={item.label}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
                    <item.icon size={15} className="shrink-0 text-gold-400" />
                    <span className="text-[11px] font-black text-bone/65">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col items-center gap-3">
                <a href="#register"
                  className="btn-shine inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-7 py-3.5 text-sm font-black text-coal-950 transition-transform hover:scale-[1.03]">
                  {isEnglish ? "Register to get started" : "سجّل لتفعيل اشتراكك"}
                </a>
                <a href="#packages"
                  className="text-[11px] font-black text-gold-300 underline underline-offset-4 hover:text-gold-200">
                  {isEnglish ? "View available plans" : "اطّلع على الباقات المتاحة"}
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
