"use client";
import { itemsTotals, type DietItem } from "@/lib/plans";
import React from "react";

type DailyMealItem = { name?: string; calories?: number; protein?: number; carbs?: number; fat?: number; [key: string]: unknown };
type DailyMealOption = { label?: string; items?: DietItem[]; [key: string]: unknown };
type DailyMealEntry = { meal?: string; mealKey?: string; sourceIndex?: number; options?: DailyMealOption[]; items?: DietItem[]; completed?: boolean; [key: string]: unknown };

export function DailyMealsSection({ data, isEnglish, dailyPlanMessage, dailyMeals = [] as DailyMealEntry[], mealKey, persistDailyMeal, setMealEditTarget, setTodayChoiceOpen, dailyPlanBusy, Trash2 , restoreCoachPlan = () => {}, openMealEditor = () => {}}: any) {
  return (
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
              {dailyMeals.map((dailyMeal: any) => {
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
                    aria-label={isEnglish ? `Mark ${meal.name} as eaten` : `Meal ${meal.name}`}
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
                        {options.map((option: any) => (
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
                      {items.map((item: any, index: number) => (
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
                                  items.filter((_: unknown, itemIndex: number) => itemIndex !== index),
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
                  {isEnglish ? "Add food or recipe" : "Add meal or recipe"}
                        </button>
                        <button
                          type="button"
                          disabled={dailyPlanBusy}
                          onClick={() => openMealEditor(mealKey, meal.name, items, completed, "replace")}
                  className="rounded-full border border-white/[0.10] px-3 py-2 text-[9px] font-black text-bone/55 disabled:opacity-50"
                        >
                  {isEnglish ? "Replace this meal" : "??????? ??????"}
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
              {isEnglish ? "No coach-plan meals are active for today." : "لا توجد وجبات نشطة من خطة المدرب لليوم."}
                </p>
              )}
              {dailyPlanMessage && (
                <p role="status" className="rounded-xl border border-white/10 px-3 py-2 text-[10px] font-bold text-bone/60">
                  {dailyPlanMessage}
                </p>
        )}
            </div>
  );
}
