"use client";

import type {
  CheckinRow,
  DietPlanRow,
  FoodRow,
  IntakeRow,
  MealLogRow,
  RecipeRow,
  WorkoutPlanRow,
  WorkoutProgressRow,
} from "@/db/schema";
import { INTAKE_GOAL_LABELS, type IntakeGoal } from "@/lib/calories";
import { computeTotals, mealOptions, optionTotals, type Meal } from "@/lib/plans";
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  Flame,
  Loader2,
  Lock,
  LogIn,
  Plus,
  Salad,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
  Timer,
  UtensilsCrossed,
  Dumbbell,
  Video,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FoodPicker } from "../coach/pickers";
import { getEmbedUrl, parseVideoUrl } from "@/lib/video";
import { useUiLanguage } from "@/lib/ui-language";

interface ClientData {
  intake: IntakeRow;
  dietPlan: DietPlanRow | null;
  workoutPlan: WorkoutPlanRow | null;
  workoutProgress: WorkoutProgressRow[];
  checkins: CheckinRow[];
  unlocked: boolean;
  unlockReason: string | null;
  foodLibrary: FoodRow[];
  recipeBook: RecipeRow[];
  todayLogs: MealLogRow[];
  todayTotals: { calories: number; protein: number; carbs: number; fats: number };
}

const STATUS_LABELS: Record<string, { label: string; classes: string }> = {
  new: { label: "جديد — قيد الإعداد", classes: "border-sky-400/40 bg-sky-500/10 text-sky-200" },
  reviewing: { label: "قيد المراجعة", classes: "border-yellow-400/40 bg-yellow-500/10 text-yellow-200" },
  active: { label: "اشتراك نشط", classes: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" },
  paused: { label: "متوقف مؤقتاً", classes: "border-white/20 bg-white/5 text-bone/60" },
};

export default function ClientPortal() {
  const isEnglish = useUiLanguage() === "en";
  const [id, setId] = useState("");
  const [phone, setPhone] = useState("");
  const [data, setData] = useState<ClientData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // المتابعة
  const [weight, setWeight] = useState("");
  const [compliance, setCompliance] = useState("90");
  const [notes, setNotes] = useState("");
  const [questions, setQuestions] = useState("");
  const [sending, setSending] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState("");
  const [checkinErr, setCheckinErr] = useState("");

  // السجل اليومي
  const [foodPicker, setFoodPicker] = useState(false);
  const [recipePicker, setRecipePicker] = useState(false);
  const [logBusy, setLogBusy] = useState(false);
  const [logMsg, setLogMsg] = useState<{ tone: "gold" | "green"; text: string } | null>(null);
  const [todayChoiceOpen, setTodayChoiceOpen] = useState(false);
  const [mealType, setMealType] = useState<"فطار"|"غداء"|"عشاء"|"سناك">("فطار");
  const [playingExercise, setPlayingExercise] = useState<{ name: string; videoUrl: string | null } | null>(null);

  const load = useCallback(async (rawId: string | number, rawPhone: string) => {
    try {
      const res = await fetch(`/api/client?id=${encodeURIComponent(rawId)}&phone=${encodeURIComponent(rawPhone)}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "تعذّر الدخول");
        return false;
      }
      setData(json.data);
      setWeight(String(json.data.intake.weight));
      return true;
    } catch {
      setError("تعذّر الاتصال بالخادم");
      return false;
    }
  }, []);

  const autoLogin = useCallback(async (rawId: string | number, rawPhone: string) => {
    setLoading(true);
    setError("");
    await load(rawId, rawPhone);
    setLoading(false);
  }, [load]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qid = (params.get("id") ?? "").replace("#", "").trim();
      const qphone = (params.get("phone") ?? "").trim();
      if (qid && qphone.length >= 8) void autoLogin(qid, qphone);
    } catch { /* تجاهل */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    await load(id, phone);
    setLoading(false);
  }

  /** إضافة صنف/وصفة إلى سجل اليوم — يخصم من الرصيد تلقائياً */
  async function addLog(payload: Record<string, unknown>) {
    if (!data) return;
    setLogBusy(true);
    setLogMsg(null);
    try {
      const res = await fetch("/api/meal-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intakeId: data.intake.id, phone, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLogMsg({ tone: "gold", text: json.error ?? "تعذّر الإضافة" });
        return;
      }
      setLogMsg({ tone: "green", text: json.message });
      await load(data.intake.id, phone);
    } catch {
      setLogMsg({ tone: "gold", text: "تعذّر الاتصال بالخادم" });
    } finally {
      setLogBusy(false);
    }
  }

  async function removeLog(log: MealLogRow) {
    if (!data) return;
    if (!confirm(`حذف «${log.name}» من سجل اليوم؟ ستُعاد سعراته لرصيدك.`)) return;
    setLogBusy(true);
    setLogMsg(null);
    try {
      const res = await fetch("/api/meal-log", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: log.id, intakeId: data.intake.id, phone }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLogMsg({ tone: "gold", text: json.error ?? "تعذّر الحذف" });
        return;
      }
      setLogMsg({ tone: "green", text: json.message });
      await load(data.intake.id, phone);
    } catch {
      setLogMsg({ tone: "gold", text: "تعذّر الاتصال بالخادم" });
    } finally {
      setLogBusy(false);
    }
  }

  async function updateLog(log: MealLogRow, grams: number, nextMealType: string) {
    if (!data) return;
    if (!Number.isFinite(grams) || grams <= 0) return;
    setLogBusy(true);
    setLogMsg(null);
    try {
      const res = await fetch("/api/meal-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: log.id, intakeId: data.intake.id, phone, grams, mealType: nextMealType }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLogMsg({ tone: "gold", text: json.error ?? "تعذّر التعديل" });
        return;
      }
      setLogMsg({ tone: "green", text: json.message });
      await load(data.intake.id, phone);
    } catch {
      setLogMsg({ tone: "gold", text: "تعذّر الاتصال بالخادم" });
    } finally {
      setLogBusy(false);
    }
  }

  async function saveWorkoutProgress(
    payload: Omit<WorkoutProgressRow, "id" | "createdAt" | "intakeId">,
  ) {
    if (!data) return;
    const res = await fetch("/api/workout-progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, intakeId: data.intake.id, phone }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error ?? "تعذّر حفظ جلسة التمرين");
    }
    setData((current) =>
      current
        ? { ...current, workoutProgress: [json.data as WorkoutProgressRow, ...current.workoutProgress] }
        : current,
    );
  }

  async function sendCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSending(true);
    setCheckinErr("");
    setCheckinMsg("");
    try {
      const res = await fetch("/api/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intakeId: data.intake.id, weight: Number(weight), compliance: Number(compliance), notes, questions }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setCheckinErr(json.error ?? "تعذّر إرسال المتابعة");
        return;
      }
      setCheckinMsg(json.message);
      setNotes("");
      setQuestions("");
      await load(data.intake.id, phone);
    } catch {
      setCheckinErr("تعذّر الاتصال بالخادم");
    } finally {
      setSending(false);
    }
  }

  /* ============================ شاشة الدخول ============================ */
  if (!data) {
    return (
      <div className="mx-auto max-w-md">
        <div className="rounded-[2rem] border border-white/10 bg-coal-900/70 p-6 backdrop-blur-xl sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold-500/15 text-gold-300">
              <LogIn size={22} />
            </span>
            <div>
              <h2 className="text-base font-black sm:text-lg">{isEnglish ? "Client portal" : "بوابة العميل"}</h2>
              <p className="text-[11px] text-bone/45">{isEnglish ? "Sign in with your client ID and phone" : "ادخل برقم المتدرب ورقم هاتفك"}</p>
            </div>
          </div>

          <form onSubmit={login} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-bone/60">{isEnglish ? "Client ID *" : "رقم المتدرب *"}</label>
              <input required value={id} onChange={(e) => setId(e.target.value)}
                className="field text-center text-lg font-black tabular-nums" placeholder="#12" dir="ltr" />
              <p className="mt-1.5 text-[10px] text-bone/40">{isEnglish ? "Provided after registration or by your coach" : "تحصل عليه بعد التسجيل أو من الكابتن"}</p>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-bone/60">{isEnglish ? "Registered phone number *" : "رقم الهاتف المسجّل *"}</label>
              <input required value={phone} onChange={(e) => setPhone(e.target.value)}
                className="field" placeholder="01xxxxxxxxx" dir="ltr" />
            </div>

            {error && (
              <div className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-[11px] font-bold leading-6 text-red-200">{error}</div>
            )}

            <button type="submit" disabled={loading}
              className="btn-shine flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-60">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              {loading ? (isEnglish ? "Signing in…" : "جارٍ التحقق…") : (isEnglish ? "Sign in" : "دخول")}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 text-[11px] leading-6 text-bone/50">
            <span className="font-black text-gold-300">{isEnglish ? "New here?" : "لم تسجّل بعد؟"}</span>{" "}
            <Link href="/#register" className="font-black text-gold-300 underline underline-offset-2">
              {isEnglish ? "Register first" : "اكمل التسجيل أولاً"}
            </Link>{" "}
            {isEnglish ? "to receive your client ID." : "واحصل على رقم المتدرب الخاص بك."}
          </div>
        </div>
      </div>
    );
  }

  /* ============================ البوابة ============================ */
  const intake = data.intake;
  const status = STATUS_LABELS[intake.status] ?? STATUS_LABELS.new;
  const meals: Meal[] = (data.dietPlan?.meals as Meal[]) ?? [];
  const totals = meals.length > 0 ? computeTotals(meals) : null;
  const goalLabel = INTAKE_GOAL_LABELS[intake.goal as IntakeGoal]?.split(" — ")[0] ?? intake.goal;

  const target = {
    calories: Math.round(intake.targetCalories),
    protein: Math.round(intake.targetProtein),
    carbs: Math.round(intake.targetCarbs),
    fats: Math.round(intake.targetFats),
  };
  const consumed = data.todayTotals;
  const remaining = {
    calories: Math.max(0, target.calories - consumed.calories),
    protein: Math.max(0, target.protein - consumed.protein),
    carbs: Math.max(0, target.carbs - consumed.carbs),
    fats: Math.max(0, target.fats - consumed.fats),
  };

  return (
    <div className="space-y-6">
      {/* رأس الملف */}
      <div className="rounded-[1.75rem] border border-gold-500/25 bg-gradient-to-b from-gold-500/[0.1] to-coal-900/70 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[10px] font-black tracking-widest text-gold-400">{isEnglish ? "Client portal" : "بوابة المتدرب"} #{intake.id}</span>
            <h1 className="mt-1.5 text-2xl font-black sm:text-3xl">{intake.name}</h1>
            <p className="mt-1.5 text-[11px] font-bold text-bone/50">
              {goalLabel} • {intake.age} سنة • {intake.height}سم / {intake.weight}كجم • {intake.trainingDays} أيام تدريب
            </p>
          </div>
          <span className={`rounded-full border px-4 py-2 text-[11px] font-black ${status.classes}`}>{status.label}</span>
        </div>
      </div>

      {/* ══ التتبع اليومي الذكي ══ */}
      <section className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 text-base font-black">
            <Flame size={18} className="text-gold-400" />
            {isEnglish ? "Your daily tracking" : "تتبّعك اليومي"}
            <span className="text-[11px] font-bold text-bone/40">
              {new Intl.DateTimeFormat("ar-EG", { dateStyle: "full" }).format(new Date())}
            </span>
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <Progress label="السعرات" unit="سعر" value={consumed.calories} target={target.calories} remaining={remaining.calories} big />
          <Progress label="البروتين" unit="جم" value={consumed.protein} target={target.protein} remaining={remaining.protein} />
          <Progress label="الكربوهيدرات" unit="جم" value={consumed.carbs} target={target.carbs} remaining={remaining.carbs} />
          <Progress label="الدهون" unit="جم" value={consumed.fats} target={target.fats} remaining={remaining.fats} />
        </div>

        {/* حالة فتح المكتبات */}
        {data.unlocked ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => setTodayChoiceOpen(true)} disabled={logBusy}
              className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-60">
              <Salad size={17} />
              هتاكل إيه النهاردة؟
            </button>
          </div>
        ) : (
          <LockedBanner reason={data.unlockReason} />
        )}

        {logMsg && (
          <div className={`mt-4 rounded-2xl border px-4 py-3 text-[11px] font-bold leading-6 ${
            logMsg.tone === "green" ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-amber-400/40 bg-amber-500/10 text-amber-200"
          }`}>
            {logMsg.text}
          </div>
        )}

        {/* سجل اليوم */}
        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <h3 className="text-xs font-black text-bone/60">
            {isEnglish ? `Today's meal log (${data.todayLogs.length})` : `سجل وجبات اليوم (${data.todayLogs.length})`}
          </h3>
          {data.todayLogs.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-5 text-center text-[11px] font-bold text-bone/35">
              {data.unlocked
                ? "لم تسجّل أي وجبة اليوم بعد — ابدأ بإضافة أول صنف."
                : "سيظهر سجل وجباتك اليومي هنا بعد تفعيل اشتراكك."}
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {data.todayLogs.map((log) => (
                <div key={log.id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
                    {log.kind === "recipe" ? <BookOpen size={15} /> : <Salad size={15} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold">{log.name}</span>
                    <span className="mt-0.5 block text-[10px] font-bold text-bone/45">
                      {log.grams ? `${log.grams} جم • ` : ""}
                      ب {Math.round(log.protein)} • ك {Math.round(log.carbs)} • د {Math.round(log.fats)}
                    </span>
                  </span>
                  <span className="text-end">
                    <span className="block text-base font-black text-gold-300">−{Math.round(log.calories)}</span>
                    <span className="block text-[9px] font-bold text-bone/35">سعرة</span>
                  </span>
                  <select
                    value={(log as MealLogRow & { mealType?: string }).mealType ?? "سناك"}
                    onChange={(e) => void updateLog(log, log.grams ?? 100, e.target.value)}
                    className="field w-full px-3 py-2 text-[10px] sm:w-28"
                  >
                    {["فطار","غداء","عشاء","سناك"].map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                  <input
                    type="number"
                    min={1}
                    defaultValue={log.grams ?? 100}
                    onBlur={(e) => void updateLog(log, Number(e.target.value), (log as MealLogRow & { mealType?: string }).mealType ?? "سناك")}
                    className="field w-24 text-center text-xs"
                    aria-label="كمية الوجبة بالجرام"
                  />
                  <button onClick={() => removeLog(log)} disabled={logBusy}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-bone/40 transition hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
                    aria-label="حذف من السجل">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* الخطط */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
          <h2 className="flex items-center gap-2.5 text-base font-black">
            <UtensilsCrossed size={18} className="text-gold-400" />
            {isEnglish ? "Your nutrition plan" : "نظامك الغذائي"}
            {totals && (
              <span className="mr-auto rounded-full bg-gold-500/15 px-3 py-1 text-[10px] font-black text-gold-300">
                {totals.calories} سعر
              </span>
            )}
          </h2>
          {!data.dietPlan ? (
            data.unlocked ? (
              <div className="mt-4 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] p-4">
                <h3 className="text-sm font-black text-gold-300">{isEnglish ? "What will you eat today?" : "هتاكل إيه النهاردة؟"}</h3>
                <p className="mt-2 text-[11px] leading-6 text-bone/55">
                  {isEnglish ? "Choose a meal, food or recipe, and portion. Your remaining daily targets update immediately." : "اختَر الوجبة واختَر من مكتبة الأكل أو الوصفات وحدد الكمية؛ يخصم المتبقي فوراً."}
                </p>
                <button onClick={() => setTodayChoiceOpen(true)} className="btn-shine mt-4 w-full rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3 text-xs font-black text-coal-950">
                  {isEnglish ? "Choose today's meal" : "اختار أكلك النهاردة"}
                </button>
              </div>
            ) : (
              <EmptyBox text="خطتك الغذائية قيد الإعداد من الكابتن — ستجدها هنا فوراً بعد اعتمادها." />
            )
          ) : (
            <div className="mt-4 space-y-3">
              {meals.map((meal, mi) => {
                const options = mealOptions(meal);
                const multi = options.length > 1;
                return (
                  <div key={mi} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-gold-300">{meal.name}</h3>
                      {multi && (
                        <span className="rounded-full bg-white/5 px-2.5 py-1 text-[9px] font-black text-bone/55">
                          {options.length} خيارات — اختر واحداً
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 space-y-2.5">
                      {options.map((option) => {
                        const ot = optionTotals(option);
                        return (
                          <div key={option.id} className={multi ? "rounded-xl border border-white/[0.06] bg-coal-950/40 p-3" : ""}>
                            {multi && (
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-black">{option.name}</span>
                                <span className="text-[10px] font-black text-gold-300/90">{ot.calories} سعر</span>
                              </div>
                            )}
                            <ul className="space-y-1.5">
                              {option.items.map((item, ii) => (
                                <li key={ii} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-bone/60">
                                  <span className="font-bold text-bone/85">{item.name} — {item.grams} جم</span>
                                  <span className="font-black text-gold-300/80">{Math.round((item.kcal * item.grams) / 100)} سعر</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                    {multi && (
                      <div className="mt-2.5 rounded-lg border border-gold-500/25 bg-gold-500/[0.06] px-3 py-2 text-center text-[10px] font-black text-gold-200">
                        💡 اختر خياراً واحداً فقط من الخيارات المتاحة لهذه الوجبة.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
          <h2 className="flex items-center gap-2.5 text-base font-black">
            <Dumbbell size={18} className="text-gold-400" />
            {isEnglish ? "Your workout plan" : "برنامجك التدريبي"}
          </h2>
          {!data.workoutPlan ? (
            <EmptyBox text="جدولك التدريبي قيد الإعداد — يظهر هنا بعد اعتماده من الكابتن." />
          ) : (
            <div className="mt-4 space-y-3">
              {(data.workoutPlan.days as { title: string; entries: { name: string; muscleGroup: string; sets: number; reps: string; videoUrl?: string | null }[] }[]).map((day, di) => (
                <div key={di} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                  <h3 className="text-sm font-extrabold text-gold-300">{day.title}</h3>
                  <div className="mt-3 space-y-3">
                    {day.entries.map((entry, ei) => (
                      <WorkoutExerciseLogger
                        key={`${di}-${ei}`}
                        dayTitle={day.title}
                        exerciseName={entry.name}
                        muscleGroup={entry.muscleGroup}
                        plannedSets={entry.sets}
                        plannedReps={entry.reps}
                        history={data.workoutProgress.filter((log) => log.exerciseName === entry.name)}
                        isEnglish={isEnglish}
                        onPlayVideo={() => setPlayingExercise({ name: entry.name, videoUrl: entry.videoUrl ?? null })}
                        onSave={saveWorkoutProgress}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* المتابعة الأسبوعية */}
      <section className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-black">
          <CalendarCheck size={18} className="text-gold-400" />
          {isEnglish ? "Your weekly check-in" : "متابعتك الأسبوعية"}
        </h2>
        <p className="mt-1.5 text-[11px] text-bone/45">
          سجّل وزنك ونسبة التزامك الأسبوعية وأرسل أسئلتك — يرد عليك الكابتن شخصياً.
        </p>

        <form onSubmit={sendCheckin} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">وزنك الحالي (كجم) *</label>
            <div className="relative">
              <Scale size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-bone/35" />
              <input required type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} className="field pr-10" />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-[11px] font-bold text-bone/60">نسبة الالتزام: {compliance}%</label>
            <input type="range" min={0} max={100} step={5} value={compliance} onChange={(e) => setCompliance(e.target.value)} className="w-full accent-gold-500" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">ملاحظاتك (اختياري)</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="field resize-none" placeholder="مثال: حسيت بنشاط أكتر…" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">أسئلتك للكابتن (اختياري)</label>
            <textarea rows={2} value={questions} onChange={(e) => setQuestions(e.target.value)} className="field resize-none" placeholder="مثال: أقدر أكل بيتزا في يوم الريفيال؟" />
          </div>

          {checkinErr && <div className="sm:col-span-2 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-bold text-red-200">{checkinErr}</div>}
          {checkinMsg && <div className="sm:col-span-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-[11px] font-bold text-emerald-200">{checkinMsg}</div>}

          <button type="submit" disabled={sending}
            className="btn-shine flex items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-60 sm:col-span-2">
            {sending ? <Loader2 size={16} className="animate-spin" /> : <TrendingDown size={16} />}
            {sending ? "جارٍ الإرسال…" : "إرسال المتابعة الأسبوعية"}
          </button>
        </form>

        {data.checkins.length > 0 && (
          <div className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
            <h3 className="text-xs font-black text-bone/60">سجل متابعاتك ({data.checkins.length})</h3>
            {data.checkins.map((c) => (
              <div key={c.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-bone/70">
                    {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date(c.createdAt))}
                  </span>
                  <span className="flex items-center gap-2 text-[10px] font-black">
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-bone/60">{c.weight} كجم</span>
                    <span className={`rounded-full px-2.5 py-1 ${c.compliance >= 80 ? "bg-emerald-500/15 text-emerald-300" : c.compliance >= 50 ? "bg-yellow-500/15 text-yellow-300" : "bg-red-500/15 text-red-300"}`}>
                      التزام {c.compliance}%
                    </span>
                  </span>
                </div>
                {c.notes && <p className="mt-2 text-[11px] leading-6 text-bone/55">📝 {c.notes}</p>}
                {c.questions && <p className="mt-1.5 text-[11px] leading-6 text-bone/55">❓ {c.questions}</p>}
                {c.coachReply ? (
                  <div className="mt-3 rounded-xl border border-gold-500/30 bg-gold-500/[0.07] px-3.5 py-2.5">
                    <p className="text-[10px] font-black text-gold-300">رد الكابتن عبد الله:</p>
                    <p className="mt-1 text-[11px] leading-6 text-bone/75">{c.coachReply}</p>
                  </div>
                ) : (
                  <p className="mt-2.5 text-[10px] font-bold text-bone/35">⏳ في انتظار رد الكابتن…</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        onClick={() => {
          setData(null); setId(""); setPhone("");
          try { window.history.replaceState({}, "", "/dashboard"); } catch { /* تجاهل */ }
        }}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 text-[11px] font-black text-bone/50 transition hover:text-gold-300"
      >
        <ArrowLeft size={13} />
        خروج
      </button>

      {todayChoiceOpen && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-coal-950/85 p-4 backdrop-blur-sm" onClick={() => setTodayChoiceOpen(false)}>
          <div className="w-full max-w-lg rounded-[1.75rem] border border-gold-500/25 bg-coal-900 p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-black">هتاكل إيه النهاردة؟</h3>
              <button onClick={() => setTodayChoiceOpen(false)} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-bone/60">×</button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(["فطار","غداء","عشاء","سناك"] as const).map((type) => (
                <button key={type} type="button" onClick={() => setMealType(type)}
                  className={`rounded-xl border py-3 text-xs font-black ${mealType === type ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55"}`}>
                  {type}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button onClick={() => { setTodayChoiceOpen(false); setFoodPicker(true); }} className="btn-shine rounded-2xl bg-gradient-to-l from-gold-300 to-gold-600 px-4 py-4 text-sm font-black text-coal-950">مكتبة الأكل</button>
              <button onClick={() => { setTodayChoiceOpen(false); setRecipePicker(true); }} className="rounded-2xl border border-gold-500/40 px-4 py-4 text-sm font-black text-gold-300">كتاب وصفات الأكل</button>
            </div>
          </div>
        </div>
      )}

      {/* منتقي الأطعمة من المكتبة */}
      <FoodPicker
        open={foodPicker}
        onClose={() => setFoodPicker(false)}
        foods={data.foodLibrary}
        mealName="أضف إلى سجل اليوم"
        onPick={(food) => {
          setFoodPicker(false);
          const grams = Number(window.prompt(`كم جرام من «${food.name}»؟`, "100") ?? "");
          if (Number.isFinite(grams) && grams > 0) {
            void addLog({ kind: "food", foodId: food.id, grams, mealType });
          }
        }}
      />

      {/* منتقي الوصفات */}
      <RecipePicker
        open={recipePicker}
        onClose={() => setRecipePicker(false)}
        recipes={data.recipeBook}
        onPick={(recipe, grams) => {
          setRecipePicker(false);
          void addLog({ kind: "recipe", recipeId: recipe.id, grams, mealType });
        }}
      />

      {playingExercise && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-coal-950/85 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPlayingExercise(null);
          }}
        >
          <section className="w-full max-w-3xl rounded-3xl border border-gold-500/30 bg-coal-900 p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-black">{playingExercise.name}</h3>
              <button
                type="button"
                onClick={() => setPlayingExercise(null)}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-bone/60"
                aria-label="إغلاق الفيديو"
              >
                ×
              </button>
            </div>
            {(() => {
              const source = parseVideoUrl(playingExercise.videoUrl);
              if (source.type === "youtube") {
                return (
                  <iframe
                    src={getEmbedUrl(source.videoId)}
                    title={playingExercise.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="aspect-video w-full rounded-2xl bg-black"
                  />
                );
              }
              if (source.type === "direct") {
                return (
                  <video
                    src={source.url}
                    controls
                    playsInline
                    autoPlay
                    className="aspect-video w-full rounded-2xl bg-black object-contain"
                  />
                );
              }
              return (
                <p className="grid min-h-48 place-items-center rounded-2xl border border-dashed border-white/15 px-5 text-center text-sm font-bold text-bone/55">
                  لم يُعيّن فيديو لهذا التمرين بعد.
                </p>
              );
            })()}
          </section>
        </div>
      )}
    </div>
  );
}

/* ====================== مكوّنات مساعدة ====================== */

function WorkoutExerciseLogger({
  dayTitle,
  exerciseName,
  muscleGroup,
  plannedSets,
  plannedReps,
  history,
  isEnglish,
  onPlayVideo,
  onSave,
}: {
  dayTitle: string;
  exerciseName: string;
  muscleGroup: string;
  plannedSets: number;
  plannedReps: string;
  history: WorkoutProgressRow[];
  isEnglish: boolean;
  onPlayVideo: () => void;
  onSave: (payload: Omit<WorkoutProgressRow, "id" | "createdAt" | "intakeId">) => Promise<void>;
}) {
  const [weightKg, setWeightKg] = useState("0");
  const [sets, setSets] = useState(String(plannedSets));
  const [reps, setReps] = useState(String(Number.parseInt(plannedReps, 10) || 10));
  const [restSeconds, setRestSeconds] = useState("90");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const recent = [...history].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const latest = recent[0];
  const previous = recent[1];
  const latestVolume = latest ? latest.weightKg * latest.sets * latest.reps : 0;
  const previousVolume = previous ? previous.weightKg * previous.sets * previous.reps : 0;
  const volumeChange = Math.round(latestVolume - previousVolume);
  const weightChange = latest && previous ? latest.weightKg - previous.weightKg : 0;
  const repsChange = latest && previous ? latest.reps - previous.reps : 0;
  const improved = weightChange > 0 || repsChange > 0 || volumeChange > 0;

  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => {
      setTimerSeconds((current) => {
        if (current <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({
        dayTitle,
        exerciseName,
        weightKg: Number(weightKg),
        sets: Number(sets),
        reps: Number(reps),
        restSeconds: Number(restSeconds),
        notes: notes.trim() || null,
      });
      setNotes("");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this session.");
    } finally {
      setBusy(false);
    }
  }

  function toggleRestTimer() {
    if (timerRunning) {
      setTimerRunning(false);
      setTimerSeconds(0);
      return;
    }
    const duration = Number(restSeconds);
    if (Number.isInteger(duration) && duration > 0) {
      setTimerSeconds(duration);
      setTimerRunning(true);
    }
  }

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-coal-950/45 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-xs font-black text-bone/90">{exerciseName}</h4>
          <p className="mt-1 text-[10px] font-semibold text-bone/45">
            {muscleGroup} · {isEnglish ? "Plan" : "الخطة"}: {plannedSets} × {plannedReps}
          </p>
        </div>
        <button
          type="button"
          onClick={onPlayVideo}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-3 text-[10px] font-bold text-bone/55 transition hover:border-gold-500/40 hover:text-gold-300"
          aria-label={`${isEnglish ? "Play video for" : "تشغيل فيديو"} ${exerciseName}`}
        >
          <Video size={13} />
          {isEnglish ? "Video" : "فيديو"}
        </button>
      </div>

      <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-[9px] font-bold text-bone/50">
          {isEnglish ? "Weight (kg)" : "الوزن (kg)"}
          <input
            required
            type="number"
            min="0"
            max="1000"
            step="0.25"
            value={weightKg}
            onChange={(event) => setWeightKg(event.target.value)}
            className="field mt-1 !px-2.5 !py-2 text-xs"
          />
        </label>
        <label className="text-[9px] font-bold text-bone/50">
          {isEnglish ? "Sets" : "المجاميع"}
          <input
            required
            type="number"
            min="1"
            max="30"
            step="1"
            value={sets}
            onChange={(event) => setSets(event.target.value)}
            className="field mt-1 !px-2.5 !py-2 text-xs"
          />
        </label>
        <label className="text-[9px] font-bold text-bone/50">
          {isEnglish ? "Reps" : "العدات"}
          <input
            required
            type="number"
            min="1"
            max="200"
            step="1"
            value={reps}
            onChange={(event) => setReps(event.target.value)}
            className="field mt-1 !px-2.5 !py-2 text-xs"
          />
        </label>
        <label className="text-[9px] font-bold text-bone/50">
          {isEnglish ? "Rest (sec)" : "الراحة (ثانية)"}
          <input
            required
            type="number"
            min="0"
            max="3600"
            step="1"
            value={restSeconds}
            onChange={(event) => setRestSeconds(event.target.value)}
            className="field mt-1 !px-2.5 !py-2 text-xs"
          />
        </label>
        <label className="col-span-2 text-[9px] font-bold text-bone/50 sm:col-span-3">
          {isEnglish ? "Quick note (optional)" : "ملاحظة سريعة (اختياري)"}
          <input
            value={notes}
            maxLength={500}
            onChange={(event) => setNotes(event.target.value)}
            className="field mt-1 !px-2.5 !py-2 text-xs"
            placeholder={isEnglish ? "How did this set feel?" : "كيف كان أداؤك؟"}
          />
        </label>
        <div className="col-span-2 flex items-end gap-2 sm:col-span-1">
          <button
            type="button"
            onClick={toggleRestTimer}
            disabled={!timerRunning && Number(restSeconds) <= 0}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gold-500/30 px-2 text-[10px] font-black text-gold-300 disabled:opacity-40"
          >
            <Timer size={13} />
            {timerRunning
              ? `${timerSeconds}s`
              : isEnglish ? "Start rest" : "ابدأ الراحة"}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-10 flex-1 rounded-xl bg-gold-500 px-2 text-[10px] font-black text-coal-950 disabled:opacity-50"
          >
            {busy ? "…" : isEnglish ? "Save session" : "حفظ الجلسة"}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mt-2 text-[10px] font-bold text-red-300">{error}</p>}

      {recent.length > 0 && (
        <div className="mt-3 border-t border-white/[0.07] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-[10px] font-black text-bone/70">
              {isEnglish ? `Progress history (${recent.length})` : `سجل التطور (${recent.length})`}
            </h5>
            {previous && (
              <span className={`inline-flex flex-wrap items-center gap-1 rounded-full px-2 py-1 text-[9px] font-black ${
                improved ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-200"
              }`}>
                <TrendingUp size={11} />
                {isEnglish ? "Change" : "التغيير"}: {isEnglish ? "weight" : "وزن"} {weightChange > 0 ? "+" : ""}{weightChange.toFixed(2)} kg ·
                {" "}{isEnglish ? "reps" : "عدات"} {repsChange > 0 ? "+" : ""}{repsChange} ·
                {" "}{isEnglish ? "volume" : "حجم"} {volumeChange > 0 ? "+" : ""}{volumeChange}
              </span>
            )}
          </div>
          <div className="mt-2 space-y-1.5">
            {recent.slice(0, 5).map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-white/[0.025] px-2.5 py-2 text-[9px]">
                <span className="font-bold text-bone/55">
                  {new Intl.DateTimeFormat(isEnglish ? "en" : "ar-EG", { dateStyle: "medium" }).format(new Date(log.createdAt))}
                </span>
                <span className="font-black text-bone/80" dir="ltr">
                  {log.weightKg} kg · {log.sets} × {log.reps}
                </span>
                <span className="font-bold text-bone/50" dir="ltr">
                  {log.restSeconds}s {isEnglish ? "rest" : "راحة"}
                </span>
                <span className="font-bold text-gold-300/80" dir="ltr">
                  {isEnglish ? "Volume" : "الحجم"}: {Math.round(log.weightKg * log.sets * log.reps)}
                </span>
                {log.notes && <p className="w-full text-start font-semibold text-bone/55">{log.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function Progress({ label, unit, value, target, remaining, big }: {
  label: string; unit: string; value: number; target: number; remaining: number; big?: boolean;
}) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const over = value > target;
  return (
    <div className={`rounded-2xl border p-3.5 ${big ? "border-gold-500/50 bg-gold-500/[0.08]" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[10px] font-black ${big ? "text-gold-300" : "text-bone/55"}`}>{label}</span>
        <span className="text-[9px] font-bold text-bone/40">من {target} {unit}</span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className={`text-xl font-black tabular-nums ${over ? "text-red-300" : big ? "text-gold-300" : "text-bone"}`}>{Math.round(value)}</span>
        <span className="text-[10px] font-bold text-bone/40">{unit}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={`h-full rounded-full transition-all duration-500 ${over ? "bg-gradient-to-l from-red-400 to-red-500" : "bg-gradient-to-l from-gold-300 to-gold-600"}`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className={`mt-1.5 text-[10px] font-black ${over ? "text-red-300" : "text-emerald-300"}`}>
        {over ? `تجاوزت بـ ${Math.round(value - target)} ${unit}` : `المتبقي: ${Math.round(remaining)} ${unit}`}
      </div>
    </div>
  );
}

function LockedBanner({ reason }: { reason: string | null }) {
  return (
    <div className="mt-5 flex items-start gap-3.5 rounded-2xl border border-amber-400/30 bg-amber-500/[0.07] px-5 py-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300">
        <Lock size={20} />
      </span>
      <div>
        <p className="text-[12px] font-black leading-7 text-amber-200">
          مكتبة الأكل وكتاب الوصفات متاحان <span className="font-black">حصرياً للمشتركين</span>.
        </p>
        <p className="mt-1 text-[11px] leading-6 text-amber-200/70">
          {reason ?? "فعّل اشتراكك وحدّد الكابتن أهدافك لفتح المكتبتين."}
        </p>
      </div>
    </div>
  );
}

function RecipePicker({ open, onClose, recipes, onPick }: {
  open: boolean; onClose: () => void; recipes: RecipeRow[];
  onPick: (recipe: RecipeRow, grams: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [grams, setGrams] = useState("100");
  if (!open) return null;
  const filtered = recipes.filter((r) =>
    (!query.trim() || r.name.includes(query.trim())) &&
    (!openCat || r.category === openCat),
  );
  const cats = Array.from(new Set(recipes.map((r) => r.category)));

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto overscroll-contain bg-coal-950/85 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}>
      <div className="modal-sheet my-4 w-full max-w-2xl rounded-[1.5rem] border border-gold-500/25 bg-coal-900 p-5 sm:rounded-[1.75rem] sm:p-6"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-black">كتاب الوصفات</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-bone/60">
            <ChevronDown size={16} className="rotate-180" />
          </button>
        </div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} className="field mt-4" placeholder="ابحث في الوصفات…" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => setOpenCat(null)}
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-black transition ${!openCat ? "bg-gold-500 text-coal-950" : "border border-white/10 text-bone/55"}`}>
            الكل
          </button>
          {cats.map((c) => (
            <button key={c} onClick={() => setOpenCat(openCat === c ? null : c)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-black transition ${openCat === c ? "bg-gold-500 text-coal-950" : "border border-white/10 text-bone/55"}`}>
              {c}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2">
          <span className="text-[11px] font-bold text-bone/55">كمية الحصة</span>
          <input type="number" min={10} value={grams} onChange={(e)=>setGrams(e.target.value)} className="field w-28 text-center text-xs" dir="ltr" />
          <span className="text-[10px] font-bold text-bone/40">جم</span>
        </div>

        <div className="mt-4 max-h-[52vh] space-y-2 overflow-y-auto overscroll-contain pl-1">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-bone/40">لا توجد وصفات مطابقة</p>
          ) : (
            filtered.map((recipe) => (
              <button key={recipe.id} onClick={() => onPick(recipe, Number(grams) || 100)}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-start transition hover:border-gold-500/50 hover:bg-gold-500/[0.07] sm:px-4 sm:py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
                  <BookOpen size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{recipe.name}</span>
                  <span className="mt-0.5 block text-[10px] font-bold text-bone/40">
                    {recipe.category} • {recipe.ingredients?.length ?? 0} مكونات
                  </span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block text-base font-black text-gold-300">{Math.round(recipe.calories)}</span>
                  <span className="block text-[9px] font-bold text-bone/35">سعر</span>
                </span>
                <Plus size={16} className="shrink-0 text-gold-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="mt-4 grid place-items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-10 text-center">
      <BadgeCheck size={26} className="text-gold-400/50" />
      <p className="mt-3 max-w-xs text-[11px] font-semibold leading-6 text-bone/45">{text}</p>
    </div>
  );
}
