"use client";
import React from "react";

export function NutritionTab({ activeTab, data, dailyPlanMessage }: { activeTab: string; data: any; dailyPlanMessage?: string | null }) {
  if (activeTab !== "nutrition") return null;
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
              <span>{isEnglish ? "Calories" : "السعرات"}: {target.calories} {isEnglish ? "kcal" : "سعر"}</span>
              <span>{isEnglish ? "Protein" : "بروتين"}: {target.protein} g</span>
              <span>{isEnglish ? "Carbs" : "كارب"}: {target.carbs} g</span>
              <span>{isEnglish ? "Fat" : "دهون"}: {target.fats} g</span>
            </div>
            {totals && (
              <p className="mt-2 border-t border-white/[0.07] pt-2 text-[9px] font-bold text-bone/45">
               
               <bdi>
  {isEnglish ? "Current plan meals" : "مجموع وجبات الخطة حالياً"}:{" "}
 <span dir="ltr">{`${totals.calories} kcal · ${totals.protein}P · ${totals.carbs}C · ${totals.fats}F`}</span>
 
</bdi>
              </p>
            )}
            {totals && target?.calories ? (() => {
  const diff = totals.calories - target.calories;
  const ratio = Math.abs(diff) / target.calories;
  const tone =
    ratio <= 0.05
      ? { bar: "bg-emerald-400", text: "text-emerald-300", label: isEnglish ? "Inside guardrail (±5%)" : "داخل النطاق المسموح" }
      : ratio <= 0.1
      ? { bar: "bg-amber-400", text: "text-amber-300", label: isEnglish ? "Near limit (±10%)" : "قريب من الحد" }
      : { bar: "bg-rose-400", text: "text-rose-300", label: isEnglish ? "Outside guardrail" : "خارج النطاق المحدد" };
  const pct = Math.min(100, Math.max(0, (totals.calories / target.calories) * 100));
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
            <div className="mt-4 space-y-3">
              <p className="text-[10px] font-semibold text-bone/45">
                {isEnglish
                  ? "Today's meal checklist — check a meal after eating it. Your changes are saved for today."
                  : "قائمة وجبات اليوم — علّم على الوجبة بعد تناولها، وتُحفظ التعديلات لهذا اليوم."}
              </p>
              {data.unlocked && data.dietPlan && (
                <button
                  type="button"
                  onClick={() => void restoreCoachPlan()}
                  disabled={dailyPlanBusy || data.dailyMealStates.length === 0}
                  className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] font-black text-bone/55 transition hover:border-gold-500/35 hover:text-gold-200 disabled:opacity-40"
                >
                  {isEnglish ? "Restore coach plan" : "استعادة خطة الكابتن"}
                </button>
              )}
              {dailyMeals.map((dailyMeal) => {
                const { meal, mealKey, sourceIndex, options, items, completed } = dailyMeal;
                const mealTotals = itemsTotals(items);
                const categoryLabels = isEnglish
                  ? ["Breakfast", "Lunch", "Dinner", "Snack"]
                  : ["فطار", "غداء", "عشاء", "سناك"];
                const isDefaultOption = (option: (typeof options)[number]) =>
                  JSON.stringify(option.items) === JSON.stringify(items);
                return (
                  <div
                    key={mealKey}
                    className={`rounded-2xl border p-3.5 transition ${
                      completed
                        ? "border-emerald-400/25 bg-emerald-500/[0.04]"
                        : "border-white/[0.07] bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {data.unlocked && (
                          <input
                            type="checkbox"
                            checked={completed}
                            disabled={dailyPlanBusy}
                            onChange={(event) => void persistDailyMeal(mealKey, meal.name, items, event.target.checked)}
                            aria-label={isEnglish ? `Mark ${meal.name} as eaten` : `تحديد ${meal.name} كوجبة تم تناولها`}
                           className="h-5 w-5 shrink-0 cursor-pointer rounded accent-emerald-400"
                          />
                        )}
                        <div className="min-w-0">
                          <h3 className={`truncate text-sm font-extrabold ${
                            completed ? "text-emerald-200 line-through decoration-emerald-300/70" : "text-gold-300"
                          }`}>
                            {meal.name}
                          </h3>
                          
                        </div>
                      </div>
                      <span dir="ltr" className="rounded-full bg-gold-500/10 px-2.5 py-1 text-[9px] font-black text-gold-300">
                     {Math.round(mealTotals.calories)} kcal · {Math.round(mealTotals.protein)}P · {Math.round(mealTotals.carbs)}C · {Math.round(mealTotals.fats)}F</span>
                    </div>

                    {options.length > 1 && data.unlocked && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {options.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            disabled={dailyPlanBusy}
                            onClick={() => void persistDailyMeal(mealKey, meal.name, option.items, completed)}
                            className={`rounded-full border px-3 py-1.5 text-[9px] font-black transition ${
                              isDefaultOption(option)
                                ? "border-gold-500/40 bg-gold-500/10 text-gold-200"
                                : "border-white/10 text-bone/50 hover:border-gold-500/30"
                            }`}
                          >
                            {option.name}
                          </button>
                        ))}
                      </div>
                    )}

                    <ul className="mt-3 divide-y divide-white/5 rounded-xl bg-white/[0.02] px-3">
                      {items.map((item, index) => (
                        <li key={`${item.name}-${index}`} className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-bone/60">
                          <span className="font-bold text-bone/80">{item.name} — {item.grams} g</span>
                          <span className="inline-flex items-center gap-2">
                            <span className="font-black text-gold-300/80">
                              {Math.round((item.kcal * item.grams) / 100)} {isEnglish ? "kcal" : "سعر"}
                            </span>
                            {data.unlocked && (
                              <button
                                type="button"
                                disabled={dailyPlanBusy}
                                onClick={() => void persistDailyMeal(
                                  mealKey,
                                  meal.name,
                                  items.filter((_, itemIndex) => itemIndex !== index),
                                  completed,
                                )}
                                aria-label={isEnglish ? `Remove ${item.name}` : `حذف ${item.name} من الوجبة`}
                                className="grid h-7 w-7 place-items-center rounded-full border border-white/10 text-bone/45 hover:border-red-400/40 hover:text-red-300 disabled:opacity-50"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </span>
                        </li>
                      ))}
                      {items.length === 0 && (
                        <li className="text-[10px] font-bold text-bone/40">{isEnglish ? "No items yet." : "لا توجد أصناف في الوجبة بعد."}</li>
                      )}
                    </ul>

                    {data.unlocked && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={dailyPlanBusy}
                          onClick={() => openMealEditor(mealKey, meal.name, items, completed, "add")}
                          className="rounded-full border border-gold-500/30 px-3 py-2 text-[9px] font-black text-gold-200 disabled:opacity-50"
                        >
                          {isEnglish ? "Add food or recipe" : "إضافة طعام أو وصفة"}
                        </button>
                        <button
                          type="button"
                          disabled={dailyPlanBusy}
                          onClick={() => openMealEditor(mealKey, meal.name, items, completed, "replace")}
                          className="rounded-full border border-white/10 px-3 py-2 text-[9px] font-black text-bone/55 disabled:opacity-50"
                        >
                          {isEnglish ? "Replace this meal" : "استبدال الوجبة"}
                        </button>
                        </div>
                        <button
                          type="button"
                          disabled={dailyPlanBusy}
                          onClick={() => void persistDailyMeal(mealKey, meal.name, [], false, true)}
                          className="rounded-full border border-red-400/20 px-3 py-2 text-[9px] font-black text-red-200/75 disabled:opacity-50 inline-flex shrink-0 items-center justify-center whitespace-nowrap"
                        >
                          {isEnglish ? "Remove meal today" : "حذف الوجبة اليوم"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {dailyMeals.length === 0 && (
                <p className="rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-[10px] font-bold text-bone/40">
                  {isEnglish ? "No coach-plan meals are active for today." : "لا توجد وجبات نشطة من خطة الكابتن لهذا اليوم."}
                </p>
              )}
              {dailyPlanMessage && (
                <p role="status" className="rounded-xl border border-white/10 px-3 py-2 text-[10px] font-bold text-bone/60">
                  {dailyPlanMessage}
                </p>
        )}
            </div>
        </section>
  );
}
