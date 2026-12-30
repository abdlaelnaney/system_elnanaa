"use client";
import { Trash2, UtensilsCrossed } from "lucide-react";
import React from "react";
import { DailyMealsSection } from "./DailyMealsSection";

function DefaultEmptyBox({ text }: { text: string }) {
  return <div className="text-xs text-bone/60">{text}</div>;
}

export function NutritionTab({
  activeTab,
  data,
  dailyPlanMessage,
  isEnglish = false,
  target = null,
  totals = null,
  dailyMeals = [],
  mealKey = "",
  dailyPlanBusy = false,
  persistDailyMeal = () => {},
  setMealEditTarget = () => {},
  setTodayChoiceOpen = () => {},
  restoreCoachPlan = () => {},
  EmptyBox = DefaultEmptyBox,
}: {
  activeTab: string;
  data: any;
  dailyPlanMessage?: string | null;
  isEnglish?: boolean;
  target?: { calories: number; protein: number; carbs: number; fats: number } | null;
  totals?: { calories: number; protein: number; carbs: number; fats: number } | null;
  dailyMeals?: any[];
  mealKey?: string;
  dailyPlanBusy?: boolean;
  persistDailyMeal?: (...args: any[]) => any;
  setMealEditTarget?: (v: any) => void;
  setTodayChoiceOpen?: (v: boolean) => void;
  restoreCoachPlan?: () => void | Promise<void>;
  EmptyBox?: React.ComponentType<{ text: string }>;
}) {
  if (activeTab !== "nutrition") return null;
  const resolvedTarget = target ?? data?.dietPlan?.target ?? data?.target ?? { calories: 0, protein: 0, carbs: 0, fats: 0 };
  const resolvedTotals = totals ?? data?.dietPlan?.totals ?? data?.totals ?? null;
  return (
        <section className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
          <h2 className="flex items-center gap-2.5 text-base font-black">
            <UtensilsCrossed size={18} className="text-gold-400" />
            {isEnglish ? "Your nutrition plan" : "نظامك الغذائي"}
          </h2>
          <div className="mt-3 rounded-xl border border-gold-500/20 bg-gold-500/[0.04] p-3">
            <p className="text-[10px] font-black text-gold-200">
              {data.dietPlan
                ? (isEnglish ? "Assigned plan targets" : "المستهدف من الخطة المعينة")
                : (isEnglish ? "Current daily targets" : "المستهدف اليومي الحالي")}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] font-bold text-bone/65 sm:grid-cols-4">
              <span>{isEnglish ? "Calories" : "السعرات"}: {resolvedTarget.calories} {isEnglish ? "kcal" : "سعر"}</span>
              <span>{isEnglish ? "Protein" : "بروتين"}: {resolvedTarget.protein} g</span>
              <span>{isEnglish ? "Carbs" : "كارب"}: {resolvedTarget.carbs} g</span>
              <span>{isEnglish ? "Fat" : "دهون"}: {resolvedTarget.fats} g</span>
            </div>
            {resolvedTotals && (
              <p className="mt-2 border-t border-white/[0.07] pt-2 text-[9px] font-bold text-bone/45">
               
               <bdi>
            {isEnglish ? "Current plan meals" : "Current plan meals"}
 <span dir="ltr">{`${resolvedTotals.calories} kcal · ${resolvedTotals.protein}P · ${resolvedTotals.carbs}C · ${resolvedTotals.fats}F`}</span>
 
</bdi>
              </p>
            )}
            {resolvedTotals && target?.calories ? (() => {
  const diff = resolvedTotals.calories - resolvedTarget.calories;
  const ratio = Math.abs(diff) / resolvedTarget.calories;
  const tone =
    ratio <= 0.05
      ? { bar: "bg-emerald-400", text: "text-emerald-300", label: isEnglish ? "Inside guardrail (±5%)" : "داخل النطاق المسموح" }
      : ratio <= 0.1
      ? { bar: "bg-amber-400", text: "text-amber-300", label: isEnglish ? "Near limit (±10%)" : "قريب من الحد" }
      : { bar: "bg-rose-400", text: "text-rose-300", label: isEnglish ? "Outside guardrail" : "خارج النطاق المحدد" };
  const pct = Math.min(100, Math.max(0, (resolvedTotals.calories / resolvedTarget.calories) * 100));
  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className={tone.text}>{tone.label}</span>
        <span dir="ltr" className="text-bone/70">{diff > 0 ? `+${Math.round(diff)}` : Math.round(diff)} kcal</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className={`h-full ${tone.bar} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
})() : null}
          </div>
          {!data.dietPlan ? (
            data.unlocked ? (
              <div className="mt-4 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-4">
                <h3 className="text-sm font-black text-gold-300">{isEnglish ? "What will you eat today?" : "هتاكل إيه النهاردة؟"}</h3>
                <p className="mt-2 text-[11px] leading-6 text-bone/55">
                  {isEnglish ? "Choose a meal, food or recipe, and portion. Your remaining daily targets update immediately." : "اختَر الوجبة واختَر من مكتبة الأكل أو الوصفات وحدد الكمية؛ يخصم المتبقي فوراً."}
                </p>
                <button onClick={() => { setMealEditTarget(null); setTodayChoiceOpen(true); }} className="btn-shine mt-4 w-full rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3 text-xs font-black text-coal-950">
                  {isEnglish ? "Choose today's meal" : "اختار أكلك النهاردة"}
                </button>
              </div>
            ) : (
              <EmptyBox text="خطتك الغذائية قيد الإعداد من الكابتن — ستجدها هنا فوراً بعد اعتمادها." />
            )
          ) : (
        <DailyMealsSection
          data={data}
          isEnglish={isEnglish}
          dailyPlanMessage={dailyPlanMessage}
          dailyMeals={dailyMeals}
          mealKey={mealKey}
          persistDailyMeal={persistDailyMeal}
          setMealEditTarget={setMealEditTarget}
          setTodayChoiceOpen={setTodayChoiceOpen}
          dailyPlanBusy={dailyPlanBusy}
          Trash2={Trash2}
          restoreCoachPlan={restoreCoachPlan}
        />
      )}
        </section>
  );
}
