"use client";

import type { SubscriptionRow, WorkoutProgressRow } from "@/db/schema";
import { ACTIVITY_LABELS, PACKAGE_OPTIONS, type ActivityKey } from "@/lib/calories";
import { BODY_MEASUREMENT_FIELDS, type BodyMeasurementField } from "@/lib/body-measurements";
import { resolveUpload } from "@/lib/plans";
import {
  Calculator,
  CreditCard,
  FileText,
  Phone,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, LoadingGrid } from "./ui";
import type { CalcPrefill } from "./CoachCalculator";
import { useUiLanguage } from "@/lib/ui-language";

type ProgressSummary = Pick<
  WorkoutProgressRow,
  "id" | "dayTitle" | "exerciseName" | "weightKg" | "sets" | "reps" | "restSeconds" | "notes" | "createdAt"
>;
type MeasurementValues = Record<BodyMeasurementField, number | null>;
type CoachSubscription = SubscriptionRow & {
  intakeId: number | null;
  waterGoalLiters: number;
  activityLevel: ActivityKey;
  trainingDays: number;
  bodyMeasurements: {
    baseline: MeasurementValues;
    latest: MeasurementValues | null;
    latestAt: Date | string | null;
  };
  workoutProgress: ProgressSummary[];
};

const SUB_STATUS: Record<string, { label: string; classes: string }> = {
  pending: { label: "قيد المراجعة", classes: "border-yellow-400/40 bg-yellow-500/10 text-yellow-200" },
  active: { label: "نشط", classes: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" },
  done: { label: "منتهي", classes: "border-white/20 bg-white/5 text-bone/60" },
};

const MEASUREMENT_LABELS: Record<BodyMeasurementField, { ar: string; en: string }> = {
  waistCm: { ar: "الخصر", en: "Waist" },
  abdomenCm: { ar: "البطن", en: "Abdomen" },
  hipsCm: { ar: "الورك", en: "Hips" },
  chestCm: { ar: "الصدر", en: "Chest" },
  armCm: { ar: "الذراع", en: "Arm" },
  thighCm: { ar: "الفخذ", en: "Thigh" },
};

function fmtDate(value: string | Date, isEnglish: boolean) {
  return new Intl.DateTimeFormat(isEnglish ? "en" : "ar-EG", { dateStyle: "medium" }).format(new Date(value));
}

export default function ClientRequests({
  headers,
  onPrefill,
}: {
  headers: Record<string, string>;
  onPrefill: (prefill: CalcPrefill) => void;
}) {
  const isEnglish = useUiLanguage() === "en";
  const [subs, setSubs] = useState<CoachSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/coach/subscriptions", { headers, cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoadError(json.error ?? "تعذّر تحميل طلبات الاشتراك");
        return;
      }
      setLoadError("");
      setSubs(json.data ?? []);
    } catch {
      setLoadError("تعذّر الاتصال بالخادم أثناء تحميل طلبات الاشتراك");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function setStatus(sub: SubscriptionRow, status: string) {
    setLoadError("");
    setSubs((prev) => prev.map((s) => (s.id === sub.id ? { ...s, status } : s)));
    try {
      const res = await fetch("/api/coach/subscriptions", {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ id: sub.id, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error ?? "تعذّر تحديث حالة الاشتراك");
      await load();
    } catch (error) {
      await load();
      setLoadError(error instanceof Error ? error.message : "تعذّر تحديث حالة الاشتراك");
    }
  }

  if (loading) return <LoadingGrid count={4} height="h-56" />;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:p-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
          <Users size={20} />
        </span>
        <div>
          <h2 className="text-sm font-black sm:text-base">طلبات العملاء</h2>
          <p className="mt-0.5 text-[11px] text-bone/45">
            {subs.length} طلب اشتراك — اضغط «احسب وأنشئ خطة» لتعبئة الحاسبة ببيانات العميل مباشرة
          </p>
        </div>

        {loadError && (
          <div role="alert" className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-200">
            {loadError}
          </div>
        )}

      </div>

      {subs.length === 0 ? (
        <EmptyState
          icon={Users}
          text="لا توجد طلبات اشتراك — عندما يسجل العملاء من الصفحة الرئيسية ستظهر بياناتهم وملفاتهم هنا."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {subs.map((sub) => {
            const pkg = PACKAGE_OPTIONS.find((p) => p.id === sub.packageId);
            const status = SUB_STATUS[sub.status] ?? SUB_STATUS.pending;
            const uploads = [
              { name: sub.inbodyFile, label: "InBody", isPdf: true },
              { name: sub.frontPhoto, label: "أمامية", isPdf: false },
              { name: sub.sidePhoto, label: "جانبية", isPdf: false },
              { name: sub.backPhoto, label: "خلفية", isPdf: false },
            ].filter((f) => f.name);

            return (
              <article
                key={sub.id}
                className="rounded-[1.25rem] border border-white/10 bg-coal-900/70 p-4 sm:rounded-[1.5rem] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-black">
                      <UserRound size={16} className="text-gold-400" />
                      {sub.name}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-semibold text-bone/50">
                      <span className="flex items-center gap-1" dir="ltr">
                        <Phone size={11} />
                        {sub.phone}
                      </span>
                      <span>
                        {sub.age} سنة • {sub.gender === "male" ? "ذكر" : "أنثى"}
                      </span>
                      <span>
                        {sub.weight} كجم • {sub.height} سم
                      </span>
                      <span>{fmtDate(sub.createdAt, isEnglish)}</span>
                    </div>
                  </div>
                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-black ${status.classes}`}>
                    {status.label}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-gold-500/15 px-3 py-1.5 text-[10px] font-black text-gold-300">
                    {pkg?.title ?? sub.packageId} — {pkg?.price} ج.م
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-black text-bone/60">
                    <CreditCard size={11} className="text-gold-400" />
                    {sub.trainingType === "floor"
                      ? "الدفع داخل الجيم"
                      : sub.paymentMethod === "instapay" ? "InstaPay" : "فودافون كاش"}
                  </span>
                  <span className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-bold text-bone/50">
                    {sub.goal}
                  </span>
                </div>
                <BodyMeasurementsPanel
                  measurements={sub.bodyMeasurements}
                  isEnglish={isEnglish}
                />
                {sub.trainingType === "floor" && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] px-3 py-2 text-[10px] font-bold text-bone/60">
                      دفع داخل الجيم: <span className="font-black text-emerald-300">{sub.paidAmount ?? 0} ج.م</span>
                    </div>
                    <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-3 py-2 text-[10px] font-bold text-bone/60">
                      المتبقي: <span className="font-black text-amber-300">{sub.remainingAmount ?? 0} ج.م</span>
                    </div>
                  </div>
                )}
                {sub.intakeId !== null && (
                  <WaterGoalEditor
                    key={`${sub.id}-${sub.waterGoalLiters}`}
                    headers={headers}
                    intakeId={sub.intakeId}
                    initialLiters={sub.waterGoalLiters}
                    isEnglish={isEnglish}
                  />
                )}
                {sub.trainingType === "online" && sub.paymentReceipt && (
                  <a href={resolveUpload(sub.paymentReceipt)} target="_blank" rel="noreferrer"
                    className="mt-3 block overflow-hidden rounded-xl border border-gold-500/30">
                    <img src={resolveUpload(sub.paymentReceipt)} alt="وصل التحويل" className="h-32 w-full object-contain" />
                  </a>
                )}

                {sub.hasChronicCondition && (
                  <div className="mt-3 space-y-1.5 rounded-xl border border-red-400/35 bg-red-500/[0.08] p-3 text-[10px] leading-5 text-bone/65">
                    <p className="font-black text-red-200">
                      {isEnglish ? "Medical review required before confirming targets" : "تنبيه طبي: راجع الحالة قبل اعتماد السعرات والماكروز"}
                    </p>
                    <p>{isEnglish ? "Condition:" : "الحالة:"} <span className="font-bold text-bone/85">{sub.chronicDisease}{sub.diabetesType ? ` — ${sub.diabetesType === "type1" ? (isEnglish ? "Type 1" : "النوع الأول") : (isEnglish ? "Type 2" : "النوع الثاني")}` : ""}</span></p>
                    <p>{isEnglish ? "Medications:" : "الأدوية:"} <span className="font-bold text-bone/85">{sub.medications}</span></p>
                    <p>{isEnglish ? "Duration:" : "مدة الحالة:"} <span className="font-bold text-bone/85">{sub.diagnosisDuration}</span></p>
                    <p>{isEnglish ? "Doctor phone:" : "رقم الطبيب:"} <span className="font-bold text-bone/85" dir="ltr">{sub.doctorPhone}</span></p>
                  </div>
                )}

                {uploads.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-2 sm:gap-2.5">
                    {uploads.map((file) => (
                      <a
                        key={file.name}
                        href={resolveUpload(file.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative block h-16 w-16 overflow-hidden rounded-xl border border-white/10 transition hover:border-gold-500/50"
                        title={file.label}
                      >
                        {file.isPdf ? (
                          <span className="grid h-full w-full place-items-center bg-white/[0.04] text-gold-300">
                            <FileText size={18} />
                          </span>
                        ) : (
                          <img
                            src={resolveUpload(file.name)}
                            alt={file.label}
                            className="h-full w-full object-cover transition group-hover:scale-110"
                          />
                        )}
                        <span className="absolute inset-x-0 bottom-0 bg-coal-950/80 py-0.5 text-center text-[8px] font-black">
                          {file.label}
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                {sub.workoutProgress.length > 0 && (
                  <section className="mt-4 rounded-2xl border border-gold-500/20 bg-gold-500/[0.04] p-3.5">
                    <h4 className="flex items-center gap-2 text-[11px] font-black text-gold-200">
                      <TrendingUp size={14} />
                      {isEnglish ? "Progress history — recent sessions" : "سجل التطور — آخر الجلسات"}
                    </h4>
                    <div className="mt-2.5 space-y-2">
                      {sub.workoutProgress.map((session, index) => {
                        const volume = session.weightKg * session.sets * session.reps;
                        const previous = sub.workoutProgress
                          .slice(index + 1)
                          .find((item) => item.exerciseName === session.exerciseName);
                        const change = previous
                          ? volume - previous.weightKg * previous.sets * previous.reps
                          : null;
                        return (
                          <div key={session.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-black/10 px-3 py-2 text-[9px]">
                            <span className="font-bold text-bone/55">
                              {fmtDate(session.createdAt, isEnglish)} · {session.dayTitle}
                            </span>
                            <span className="font-black text-bone/80">
                              {session.exerciseName} — {session.weightKg} kg · {session.sets} × {session.reps} · {session.restSeconds}s rest
                            </span>
                            <span className="font-black text-gold-300">
                              {isEnglish ? "Volume" : "الحجم"} {Math.round(volume)}
                              {change !== null && ` (${change > 0 ? "+" : ""}${Math.round(change)})`}
                            </span>
                            {session.notes && <p className="w-full text-start font-semibold text-bone/50">{session.notes}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                  <button
                    onClick={() =>
                      onPrefill({
                        name: sub.name,
                        age: sub.age,
                        gender: sub.gender === "female" ? "female" : "male",
                        weight: sub.weight,
                        height: sub.height,
                        intakeId: sub.intakeId,
                        activityLevel: sub.activityLevel,
                        goal:
                          sub.goal === "lose" || sub.goal.includes("تخسيس")
                            ? "lose"
                            : sub.goal === "gain" || sub.goal.includes("تضخيم")
                              ? "gain"
                              : "maintain",
                      })
                    }
                    className="btn-shine inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-5 py-2.5 text-[11px] font-black text-coal-950"
                  >
                    <Calculator size={13} />
                    احسب وأنشئ خطة
                  </button>
                  {sub.status !== "active" && (
                    <button
                      onClick={() => setStatus(sub, "active")}
                      className="rounded-full border border-emerald-400/40 px-4 py-2.5 text-[10px] font-black text-emerald-200 transition hover:bg-emerald-500/10"
                    >
                      تفعيل
                    </button>
                  )}
                  {sub.status === "active" && (
                    <button
                      onClick={() => setStatus(sub, "done")}
                      className="rounded-full border border-white/15 px-4 py-2.5 text-[10px] font-black text-bone/60 transition hover:bg-white/5"
                    >
                      إنهاء
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BodyMeasurementsPanel({
  measurements,
  isEnglish,
}: {
  measurements: CoachSubscription["bodyMeasurements"];
  isEnglish: boolean;
}) {
  function chips(values: MeasurementValues) {
    return BODY_MEASUREMENT_FIELDS
      .filter((field) => values[field] !== null)
      .map((field) => (
        <span key={field} className="rounded-full border border-white/10 bg-black/10 px-2.5 py-1 text-[9px] font-bold text-bone/70">
          {isEnglish ? MEASUREMENT_LABELS[field].en : MEASUREMENT_LABELS[field].ar}: {values[field]} cm
        </span>
      ));
  }

  const baseline = chips(measurements.baseline);
  const latest = measurements.latest ? chips(measurements.latest) : [];

  return (
    <section className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
      <h4 className="text-[10px] font-black text-bone/70">
        {isEnglish ? "Body measurements (cm)" : "مقاسات الجسم بالمازورة (سم)"}
      </h4>
      <div className="mt-2">
        <p className="mb-1.5 text-[9px] font-bold text-bone/40">{isEnglish ? "Registration" : "عند التسجيل"}</p>
        <div className="flex flex-wrap gap-1.5">
          {baseline.length ? baseline : <span className="text-[9px] text-bone/35">{isEnglish ? "No measurements provided" : "لم تُسجّل مقاسات"}</span>}
        </div>
      </div>
      {measurements.latest && (
        <div className="mt-2.5 border-t border-white/[0.06] pt-2.5">
          <p className="mb-1.5 text-[9px] font-bold text-bone/40">
            {isEnglish ? "Latest follow-up" : "آخر متابعة"}
            {measurements.latestAt && ` · ${fmtDate(measurements.latestAt, isEnglish)}`}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {latest.length ? latest : <span className="text-[9px] text-bone/35">{isEnglish ? "No measurements in this follow-up" : "لم تُسجّل مقاسات في هذه المتابعة"}</span>}
          </div>
        </div>
      )}
    </section>
  );
}

function WaterGoalEditor({
  headers,
  intakeId,
  initialLiters,
  isEnglish,
}: {
  headers: Record<string, string>;
  intakeId: number;
  initialLiters: number;
  isEnglish: boolean;
}) {
  const [liters, setLiters] = useState(String(initialLiters));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/coach/water-goal", {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ intakeId, liters: Number(liters) }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        setMessage(json.error ?? (isEnglish ? "Could not save water goal." : "تعذّر حفظ هدف المياه."));
        return;
      }
      setLiters(String(json.data.waterGoalLiters));
      setMessage(isEnglish ? "Water goal saved." : "تم حفظ هدف المياه.");
    } catch {
      setMessage(isEnglish ? "Connection error." : "تعذّر الاتصال بالخادم.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-sky-400/20 bg-sky-500/[0.04] p-3">
      <label className="min-w-32 flex-1 text-[10px] font-bold text-bone/65">
        {isEnglish ? "Daily water goal (liters)" : "هدف المياه اليومي (لتر)"}
        <span className="mt-1 block text-[9px] font-medium text-bone/40">
          {isEnglish ? "Auto-filled from coach notes until you save a manual goal." : "يُستخرج من ملاحظات الخطة تلقائياً حتى تحفظ هدفاً يدوياً."}
        </span>
        <input
          required
          type="number"
          min="0.5"
          max="10"
          step="0.25"
          value={liters}
          onChange={(event) => setLiters(event.target.value)}
          className="field mt-1.5 !px-3 !py-2 text-xs"
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl border border-sky-400/30 px-4 py-2.5 text-[10px] font-black text-sky-200 disabled:opacity-50"
      >
        {busy ? "…" : isEnglish ? "Save goal" : "حفظ الهدف"}
      </button>
      {message && <p role="status" className="w-full text-[9px] font-bold text-bone/55">{message}</p>}
    </form>
  );
}
