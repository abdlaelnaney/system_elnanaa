"use client";

import {
  ACTIVITY_FACTORS,
  ACTIVITY_LABELS,
  PACKAGE_OPTIONS,
  assessIntake,
  type ActivityKey,
  type IntakeGoal,
} from "@/lib/calories";
import { BODY_MEASUREMENT_FIELDS, type BodyMeasurementField } from "@/lib/body-measurements";
import { compressImage, readAsDataUrl } from "@/lib/image";
import { useUiLanguage } from "@/lib/ui-language";
import Link from "next/link";
import {
  BadgeCheck,
  Camera,
  FileText,
  Loader2,
  RotateCcw,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "./Reveal";

type PhotoKey = "frontPhoto" | "sidePhoto" | "backPhoto";
type Status = "idle" | "sending" | "done" | "error";

const PHOTO_SLOTS: { key: PhotoKey; label: string }[] = [
  { key: "frontPhoto", label: "صورة أمامية" },
  { key: "sidePhoto", label: "صورة جانبية" },
  { key: "backPhoto", label: "صورة خلفية" },
];

const MEASUREMENT_LABELS: Record<BodyMeasurementField, { ar: string; en: string }> = {
  waistCm: { ar: "الخصر", en: "Waist" },
  abdomenCm: { ar: "البطن", en: "Abdomen" },
  hipsCm: { ar: "الورك / الأرداف", en: "Hips" },
  chestCm: { ar: "الصدر", en: "Chest" },
  armCm: { ar: "الذراع", en: "Arm" },
  thighCm: { ar: "الفخذ", en: "Thigh" },
};

/* بيانات الدفع الرسمية — مكتوبة مباشرة في الكود */
export const INSTAPAY_NUMBER = "01015556862";
export const VODAFONE_CASH_NUMBER = "01015556862";

const PAYMENT_INFO: Record<string, { title: string; lines: string[] }> = {
  instapay: {
    title: "التحويل عبر InstaPay",
    lines: [`رقم المحفظة: ${INSTAPAY_NUMBER}`, "حوّل المبلغ ثم أرسل صورة الإيصال على واتساب"],
  },
  vodafone: {
    title: "الدفع عبر فودافون كاش",
    lines: [`رقم المحفظة: ${VODAFONE_CASH_NUMBER}`, "من أي منفذ فودافون كاش أو تطبيق فودافون كاش"],
  },
};

/** يضغط الصورة في المتصفح ويرجعها كـ Data URL جاهزة للحفظ في قاعدة البيانات */
async function toDataUrl(file: File): Promise<string> {
  if (file.type === "application/pdf") return readAsDataUrl(file);
  try {
    return await compressImage(file, 1100, 0.78);
  } catch {
    return readAsDataUrl(file);
  }
}

export default function Registration() {
  const isEnglish = useUiLanguage() === "en";
  const [packageId, setPackageId] = useState<string>("transform");
  const [paymentMethod, setPaymentMethod] = useState<string>("instapay");
  const [trainingType, setTrainingType] = useState<"floor" | "online">("floor");
  const [floorPackageId, setFloorPackageId] = useState<"starter" | "transform" | "elite">("starter");
  const [paidAmount, setPaidAmount] = useState("");
  const [remainingDue, setRemainingDue] = useState<"yes"|"no">("no");
  const floorPackage = PACKAGE_OPTIONS.find((pkg) => pkg.id === floorPackageId);
  const paid = Math.max(0, Number(paidAmount) || 0);
  const [remainingOverride, setRemainingOverride] = useState("");
  const [hasChronicCondition, setHasChronicCondition] = useState<"yes" | "no">("no");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [goal, setGoal] = useState<"lose" | "maintain" | "gain">("lose");
  const [activityLevel, setActivityLevel] = useState<ActivityKey>("moderate");
  const [trainingDays, setTrainingDays] = useState("4");
  const [measurements, setMeasurements] = useState<Record<BodyMeasurementField, string>>({
    waistCm: "",
    abdomenCm: "",
    hipsCm: "",
    chestCm: "",
    armCm: "",
    thighCm: "",
  });
  const calculatedRemaining = Math.max(0, (floorPackage?.price ?? 0) - paid);
  const floorRemaining = remainingDue === "yes"
    ? Math.max(0, remainingOverride === "" ? calculatedRemaining : Number(remainingOverride) || 0)
    : 0;
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [clientId, setClientId] = useState<number | null>(null);
  const [submittedPhone, setSubmittedPhone] = useState("");
  const [formKey, setFormKey] = useState(0);

  const [inbody, setInbody] = useState<File | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<File | null>(null);
  const [paymentReceiptPreview, setPaymentReceiptPreview] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<PhotoKey, File | null>>({
    frontPhoto: null,
    sidePhoto: null,
    backPhoto: null,
  });
  const [previews, setPreviews] = useState<Record<PhotoKey, string | null>>({
    frontPhoto: null,
    sidePhoto: null,
    backPhoto: null,
  });

  const formRef = useRef<HTMLFormElement>(null);

  const estimate = useMemo(() => {
    const ageValue = Number(age);
    const weightValue = Number(weight);
    const heightValue = Number(height);
    if (
      !Number.isFinite(ageValue) || ageValue < 5 || ageValue > 100 ||
      !Number.isFinite(weightValue) || weightValue < 20 || weightValue > 300 ||
      !Number.isFinite(heightValue) || heightValue < 90 || heightValue > 230
    ) return null;

    const intakeGoal: IntakeGoal =
      goal === "gain" ? "bulk" : goal === "maintain" ? "performance" : "cut";
    return assessIntake({
      age: ageValue,
      gender,
      weight: weightValue,
      height: heightValue,
      activityLevel,
      intakeGoal,
      trainingDays: Number(trainingDays),
    });
  }, [age, weight, height, gender, goal, activityLevel, trainingDays]);

  const activityLabelsEn: Record<ActivityKey, string> = {
    sedentary: "Sedentary",
    light: "Light (1–3 training days)",
    moderate: "Moderate (3–5 training days)",
    active: "Active (6–7 training days)",
    athlete: "Athlete / strenuous daily activity",
  };

  useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (PACKAGE_OPTIONS.some((p) => p.id === id)) setPackageId(id);
    };
    window.addEventListener("elnanaa:select-package", handler);
    return () => window.removeEventListener("elnanaa:select-package", handler);
  }, []);

  function handlePhoto(key: PhotoKey, file: File | null) {
    setPhotos((prev) => ({ ...prev, [key]: file }));
    setPreviews((prev) => {
      if (prev[key]) URL.revokeObjectURL(prev[key]!);
      return { ...prev, [key]: file ? URL.createObjectURL(file) : null };
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const requiredFemaleMeasurements = [
      measurements.waistCm,
      measurements.abdomenCm,
      measurements.hipsCm,
    ];
    if (
      gender === "female" &&
      requiredFemaleMeasurements.some((value) => !Number.isFinite(Number(value)) || Number(value) <= 0)
    ) {
      setError(isEnglish
        ? "For female registrations, waist, abdomen, and hip measurements are required."
        : "للتسجيل كأنثى، يجب إدخال مقاسات الخصر والبطن والورك بالسنتيمتر.");
      setStatus("error");
      return;
    }
    setStatus("sending");
    setError("");

    try {
      const data = new FormData(form);
      data.set("language", isEnglish ? "en" : "ar");
      data.set("gender", gender);
      data.set("goal", goal);
      data.set("activityLevel", activityLevel);
      data.set("trainingDays", trainingDays);
      BODY_MEASUREMENT_FIELDS.forEach((field) => data.set(field, measurements[field]));
      data.set("trainingType", trainingType);
      data.set("packageId", trainingType === "floor" ? floorPackageId : packageId);
      data.set("paymentMethod", trainingType === "floor" ? "gym" : paymentMethod);
      data.set("paidAmount", trainingType === "floor" ? String(paid) : "0");
      data.set("remainingAmount", trainingType === "floor" ? String(floorRemaining) : "0");
      data.set("remainingDue", remainingDue);
      data.set("hasChronicCondition", hasChronicCondition);
      if (trainingType === "floor" && (!inbody || !photos.frontPhoto || !photos.sidePhoto || !photos.backPhoto)) {
        setError("تسجيل Floor يتطلب صورة InBody و3 صور للجسم بوضوح");
        setStatus("error");
        return;
      }
      if (trainingType === "online" && !paymentReceipt) {
        setError("برجاء رفع صورة وصل التحويل للأونلاين");
        setStatus("error");
        return;
      }
      if (inbody) data.set("inbody", await toDataUrl(inbody));
      if (trainingType === "online" && paymentReceipt) data.set("paymentReceipt", await toDataUrl(paymentReceipt));
      for (const { key } of PHOTO_SLOTS) {
        const file = photos[key];
        if (file) data.set(key, await toDataUrl(file));
      }

      const res = await fetch("/api/subscriptions", { method: "POST", body: data });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "حدث خطأ، برجاء المحاولة مرة أخرى");
        setStatus("error");
        return;
      }
      setMessage(json.message);
      setClientId(Number(json.clientId));
      setSubmittedPhone(String(data.get("phone") ?? ""));
      setStatus("done");
    } catch {
      setError("تعذّر إرسال الطلب، تحقق من الإنترنت وحاول مجدداً");
      setStatus("error");
    }
  }

  function reset() {
    setStatus("idle");
    setInbody(null);
    setPaymentReceipt(null);
    setPaymentReceiptPreview(null);
    setHasChronicCondition("no");
    setGender("male");
    setAge("");
    setWeight("");
    setHeight("");
    setGoal("lose");
    setActivityLevel("moderate");
    setTrainingDays("4");
    setMeasurements({
      waistCm: "",
      abdomenCm: "",
      hipsCm: "",
      chestCm: "",
      armCm: "",
      thighCm: "",
    });
    setClientId(null);
    setSubmittedPhone("");
    setRemainingDue("no");
    setRemainingOverride("");
    setPaidAmount("");
    setFormKey((k) => k + 1);
    (Object.keys(photos) as PhotoKey[]).forEach((k) => handlePhoto(k, null));
    formRef.current?.reset();
  }

  const selectedPackage = PACKAGE_OPTIONS.find((p) => p.id === packageId);

  if (status === "done") {
    return (
      <section id="register" className="relative overflow-hidden py-28 lg:py-36">
        <div className="mx-auto max-w-2xl px-5 text-center">
          <div className="rounded-[2rem] border border-gold-500/30 bg-coal-900/70 p-12">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold-500/15 text-gold-300 shadow-[0_0_50px_-10px_rgba(217,164,65,0.6)]">
              <BadgeCheck size={40} />
            </span>
            <h3 className="mt-7 text-2xl font-black leading-relaxed">
              {isEnglish ? "Your registration was received successfully." : message}
            </h3>
            <p className="mt-4 text-sm leading-8 text-bone/60">
              {isEnglish
                ? trainingType === "floor"
                  ? "Your gym-floor registration has been recorded. Confirm the package and balance with your coach."
                  : "Keep your transfer receipt. Your coach will review and activate your subscription."
                : trainingType === "floor"
                ? "تم تسجيل طلب الاشتراك داخل الجيم. سيتم تأكيد الباقة والمبلغ المتبقي مباشرة مع الكابتن."
                : "احتفظ بلقطة شاشة من إيصال الدفع — سيتم مراجعة طلبك وتفعيل اشتراكك بعد تأكيد التحويل مباشرة."}
            </p>
            {clientId && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs font-bold text-bone/60">
                  {isEnglish ? "Your client ID" : "رقم المتدرب الخاص بك"}
                </p>
                <p className="mt-1 text-2xl font-black text-gold-300" dir="ltr">#{clientId}</p>
                <Link
                  href={`/dashboard?id=${clientId}&phone=${encodeURIComponent(submittedPhone)}`}
                  className="mt-3 inline-flex rounded-full border border-gold-500/40 px-4 py-2 text-xs font-black text-gold-300"
                >
                  {isEnglish ? "Open client portal" : "الدخول إلى بوابة المتدرب"}
                </Link>
              </div>
            )}
            <button
              onClick={reset}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-gold-500/40 px-7 py-3 text-sm font-black text-gold-300 transition-all duration-300 hover:bg-gold-500 hover:text-coal-950"
            >
              <RotateCcw size={16} />
              {isEnglish ? "Register another client" : "تسجيل طلب جديد"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="register" className="relative overflow-hidden py-20 sm:py-24 lg:py-36">
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-gold-500/[0.08] blur-[130px]" />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs sm:tracking-[0.35em]">
            {isEnglish ? "05 — Registration" : "05 — نموذج الاشتراك"}
          </span>
          <h2 className="mt-4 text-3xl font-black leading-tight sm:mt-5 sm:text-4xl lg:text-5xl xl:text-6xl">
            {isEnglish ? (
              <>Enter your details and <span className="gold-gradient-text">start today</span></>
            ) : (
              <>سجّل بياناتك و<span className="gold-gradient-text">ابدأ اليوم</span></>
            )}
          </h2>
          <p className="mt-4 text-[13px] leading-7 text-bone/60 sm:mt-5 sm:text-sm sm:leading-8 lg:text-base">
            {isEnglish
              ? "Share your profile, InBody report, progress photos and payment details so your coach can prepare your plan."
              : "نموذج شامل يمكّن الكابتن من تصميم خطتك بدقة: بياناتك، تقرير InBody، صور جسمك الحالية، ووسيلة الدفع المناسبة لك."}
          </p>
        </Reveal>

        <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-coal-900/70 p-2">
          {([
            ["floor", isEnglish ? "Gym Floor" : "متدرب Floor داخل الجيم"],
            ["online", isEnglish ? "Online coaching" : "متدرب أونلاين"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTrainingType(key)}
              className={`rounded-xl px-3 py-3 text-xs font-black transition ${trainingType === key ? "bg-gold-500 text-coal-950" : "text-bone/55"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <Reveal delay={0.15}>
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="mt-10 space-y-7 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 backdrop-blur-xl sm:mt-14 sm:space-y-9 sm:rounded-[2rem] sm:p-8 lg:p-10"
          >
            {/* البيانات الشخصية */}
            <fieldset>
              <legend className="mb-4 flex items-center gap-2.5 text-base font-black sm:mb-5 sm:gap-3 sm:text-lg">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs text-gold-300 sm:h-9 sm:w-9 sm:text-sm">1</span>
                {isEnglish ? "Personal details" : "البيانات الشخصية"}
              </legend>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Full name *" : "الاسم الكامل *"}</label>
                  <input name="name" required minLength={2} className="field" placeholder={isEnglish ? "Your full name" : "مثال: أحمد محمد علي"} />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "WhatsApp number *" : "رقم الواتساب *"}</label>
                  <input name="phone" required minLength={8} className="field" placeholder="01xxxxxxxxx" dir="ltr" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Age *" : "السن *"}</label>
                  <input name="age" required type="number" min={5} max={100} value={age} onChange={(e) => setAge(e.target.value)} className="field" placeholder="24" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Weight (kg) *" : "الوزن (كجم) *"}</label>
                  <input name="weight" required type="number" step="0.1" min={20} max={300} value={weight} onChange={(e) => setWeight(e.target.value)} className="field" placeholder="85" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Height (cm) *" : "الطول (سم) *"}</label>
                  <input name="height" required type="number" min={90} max={230} value={height} onChange={(e) => setHeight(e.target.value)} className="field" placeholder="178" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Gender *" : "النوع *"}</label>
                  <select name="gender" className="field" value={gender} onChange={(e) => setGender(e.target.value === "female" ? "female" : "male")}>
                    <option value="male">{isEnglish ? "Male" : "ذكر"}</option>
                    <option value="female">{isEnglish ? "Female" : "أنثى"}</option>
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Main goal *" : "هدفك الرئيسي *"}</label>
                  <select name="goal" className="field" value={goal} onChange={(e) => setGoal(e.target.value as "lose" | "maintain" | "gain")}>
                    <option value="lose">{isEnglish ? "Fat loss" : "تخسيس وحرق دهون"}</option>
                    <option value="maintain">{isEnglish ? "Maintain weight and improve body composition" : "الحفاظ على الوزن وتحسين الشكل"}</option>
                    <option value="gain">{isEnglish ? "Muscle gain" : "تضخيم وبناء عضلات"}</option>
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Activity level" : "مستوى النشاط اليومي"}</label>
                  <select name="activityLevel" className="field" value={activityLevel} onChange={(e) => setActivityLevel(e.target.value as ActivityKey)}>
                    {(Object.keys(ACTIVITY_LABELS) as ActivityKey[]).map((level) => (
                      <option key={level} value={level}>{isEnglish ? activityLabelsEn[level] : ACTIVITY_LABELS[level]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold text-bone/60">{isEnglish ? "Training days per week" : "أيام التمرين أسبوعياً"}</label>
                  <select name="trainingDays" className="field" value={trainingDays} onChange={(e) => setTrainingDays(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6, 7].map((days) => (
                      <option key={days} value={days}>{days}</option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>

            <section className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-4 sm:p-5" aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
                  <BadgeCheck size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-gold-200">
                    {isEnglish ? "Initial calorie & macro estimate" : "التقدير الأولي للسعرات والماكروز"}
                  </h3>
                  <p className="mt-1 text-[10px] leading-5 text-bone/55">
                    {isEnglish
                      ? "Preliminary estimate — your coach will review and may adjust it before confirming your plan."
                      : "تقدير أولي قابل للمراجعة من الكابتن، وقد يتم تعديله قبل اعتماد خطتك."}
                  </p>
                  {!estimate ? (
                    <p className="mt-3 text-[11px] font-semibold text-bone/55">
                      {isEnglish ? "Enter age, weight, and height to see your estimate." : "أدخل السن والوزن والطول لعرض التقدير."}
                    </p>
                  ) : estimate.base.needsSpecialist ? (
                    <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] font-bold leading-6 text-amber-100">
                      {isEnglish
                        ? "For people under 18 with a weight-loss goal, calorie targets require review by a qualified pediatric nutrition specialist."
                        : "لمن هم دون 18 عاماً مع هدف التخسيس، لا يُنشأ هدف تلقائي ويجب مراجعة أخصائي تغذية أطفال مؤهل."}
                    </p>
                  ) : (
                    <>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[
                          [isEnglish ? "BMR" : "الأيض الأساسي BMR", estimate.base.bmr],
                          [isEnglish ? `TDEE (×${ACTIVITY_FACTORS[activityLevel]})` : `الحرق اليومي TDEE (×${ACTIVITY_FACTORS[activityLevel]})`, estimate.base.tdee],
                          [isEnglish ? "Calories / day" : "السعرات / يوم", estimate.adjustedTarget],
                          [isEnglish ? "Equation" : "المعادلة", estimate.base.isChild ? "Schofield" : "Mifflin-St Jeor"],
                        ].map(([label, value]) => (
                          <div key={String(label)} className="rounded-xl border border-white/10 bg-black/10 px-3 py-2.5">
                            <span className="block text-[9px] font-bold text-bone/40">{label}</span>
                            <span className="mt-1 block text-sm font-black text-bone/90">{typeof value === "number" ? Math.round(value).toLocaleString(isEnglish ? "en" : "ar-EG") : value}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {[
                          [isEnglish ? "Protein" : "بروتين", estimate.macros.protein, "g"],
                          [isEnglish ? "Carbs" : "كربوهيدرات", estimate.macros.carbs, "g"],
                          [isEnglish ? "Fat" : "دهون", estimate.macros.fats, "g"],
                        ].map(([label, value, unit]) => (
                          <div key={String(label)} className="rounded-xl bg-white/[0.04] px-3 py-2 text-center">
                            <span className="block text-[9px] font-bold text-bone/45">{label}</span>
                            <span className="text-xs font-black text-gold-200">{value} {unit}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            <fieldset>
              <legend className="mb-2 text-base font-black sm:text-lg">
                {isEnglish ? "Body measurements (cm)" : "مقاسات الجسم بالمازورة (سم)"}
              </legend>
              <p className="mb-4 rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-3 text-[10px] leading-6 text-bone/55">
                {isEnglish
                  ? "Measure with a flexible tape, level and snug without compressing the skin. Waist: narrowest point; abdomen: across the navel; hips: widest point. Measurements are optional for men; waist, abdomen, and hips are required for women."
                  : "استخدم مازورة مرنة أفقية دون شدّها على الجلد: الخصر عند أضيق نقطة، البطن عند مستوى السرّة، والورك عند أعرض نقطة. المقاسات اختيارية للذكر، ومقاسات الخصر والبطن والورك مطلوبة للأنثى."}
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {BODY_MEASUREMENT_FIELDS.map((field) => {
                  const requiredForFemale = gender === "female" &&
                    (field === "waistCm" || field === "abdomenCm" || field === "hipsCm");
                  const max = field === "armCm" ? 100 : field === "thighCm" ? 150 : 250;
                  return (
                    <label key={field} className="text-[11px] font-bold text-bone/65">
                      {isEnglish ? MEASUREMENT_LABELS[field].en : MEASUREMENT_LABELS[field].ar}
                      {requiredForFemale && <span className="text-red-300"> *</span>}
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          name={field}
                          type="number"
                          min={1}
                          max={max}
                          step="0.1"
                          inputMode="decimal"
                          aria-required={requiredForFemale}
                          value={measurements[field]}
                          onChange={(e) => setMeasurements((current) => ({ ...current, [field]: e.target.value }))}
                          className="field min-w-0"
                          placeholder="—"
                        />
                        <span className="text-[10px] text-bone/35">cm</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* الملفات والصور */}
            <fieldset>
              <legend className="mb-4 flex items-center gap-2.5 text-base font-black sm:mb-5 sm:gap-3 sm:text-lg">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs text-gold-300 sm:h-9 sm:w-9 sm:text-sm">2</span>
                {isEnglish ? "InBody report & body photos" : "تقرير InBody وصور الجسم"}
              </legend>

              <label className="group flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] p-4 transition-all duration-300 hover:border-gold-500/50 hover:bg-gold-500/5 sm:items-center sm:gap-4 sm:px-5 sm:py-5">
                <span className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300 sm:h-12 sm:w-12">
                    <FileText size={20} className="sm:hidden" />
                    <FileText size={22} className="hidden sm:block" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-extrabold break-words sm:text-sm">
                      {inbody ? inbody.name : trainingType === "floor" ? "ارفع نتيجة InBody (إلزامي)" : "ارفع تقرير InBody (اختياري)"}
                    </span>
                    <span className="mt-1 block text-[10px] leading-5 text-bone/45 sm:text-[11px]">
                      صورة أو PDF — يساعد الكابتن على قراءة تكوين جسمك بدقة
                    </span>
                  </span>
                </span>
                <Upload size={18} className="mt-1 shrink-0 text-bone/40 transition-colors group-hover:text-gold-300 sm:mt-0" />
                <input
                  key={`inbody-${formKey}`}
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={(e) => setInbody(e.target.files?.[0] ?? null)}
                />
              </label>

              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:mt-4 sm:gap-4">
                {PHOTO_SLOTS.map((slot) => (
                  <label
                    key={slot.key}
                    className="group relative flex aspect-[3/4] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-white/[0.02] transition-all duration-300 hover:border-gold-500/50 hover:bg-gold-500/5"
                  >
                    {previews[slot.key] ? (
                      <>
                        <img
                          src={previews[slot.key]!}
                          alt={slot.label}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            handlePhoto(slot.key, null);
                          }}
                          className="absolute left-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-coal-950/80 text-bone transition hover:bg-red-500"
                          aria-label="إزالة الصورة"
                        >
                          <X size={14} />
                        </button>
                        <span className="absolute bottom-2 right-2 rounded-full bg-coal-950/80 px-3 py-1 text-[10px] font-bold">
                          {slot.label}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-500/15 text-gold-300 transition-transform duration-300 group-hover:scale-110">
                          <Camera size={22} />
                        </span>
                        <span className="mt-3 text-sm font-extrabold">{slot.label}</span>
                        <span className="mt-1 px-4 text-center text-[10px] leading-5 text-bone/40">
                          ملابس رياضية، إضاءة واضحة، جسم كامل
                        </span>
                      </>
                    )}
                    <input
                      key={`${slot.key}-${formKey}`}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => handlePhoto(slot.key, e.target.files?.[0] ?? null)}
                    />
                  </label>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-bone/40">
                {trainingType === "floor"
                  ? "مطلوب رفع صورة InBody واضحة + 3 صور للجسم من 3 زوايا مختلفة قبل إرسال طلب Floor."
                  : "صور الجسم اختيارية للأونلاين لكنها مطلوبة لمتابعة دقيقة للتقدم — يتم ضغطها تلقائياً ولا تُنشر في أي مكان."}
              </p>
            </fieldset>

            {trainingType === "floor" && (
              <fieldset>
                <legend className="mb-4 flex items-center gap-2.5 text-base font-black sm:mb-5 sm:gap-3 sm:text-lg">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs text-gold-300 sm:h-9 sm:w-9 sm:text-sm">3</span>
                  الاشتراك داخل الجيم
                </legend>
                <p className="mb-4 rounded-2xl border border-gold-500/25 bg-gold-500/[0.06] px-4 py-3 text-[12px] font-bold leading-6 text-bone/65">
                  اشتراكك يتم مباشرة مع الكابتن داخل الجيم. لا توجد بوابة دفع إلكتروني في هذا المسار.
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  {PACKAGE_OPTIONS.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setFloorPackageId(pkg.id)}
                      className={`rounded-2xl border p-4 text-start transition ${floorPackageId === pkg.id ? "border-gold-500 bg-gold-500/10" : "border-white/10 bg-white/[0.02]"}`}
                    >
                      <span className="block text-sm font-black">{pkg.title}</span>
                      <span className="mt-2 block text-xl font-black text-gold-300">
                        {pkg.price.toLocaleString("ar-EG")} ج.م
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-bone/60">دفعت فلوس كام *</label>
                    <input
                      required
                      type="number"
                      min={0}
                      max={floorPackage?.price ?? 0}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="field text-center font-black tabular-nums"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <label className="mb-2 block text-xs font-bold text-bone/60">باقي عليك فلوس ولا لأ؟</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["yes","no"] as const).map((answer) => (
                      <button key={answer} type="button" onClick={() => setRemainingDue(answer)}
                        className={`rounded-xl border py-3 text-xs font-black ${remainingDue === answer ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55"}`}>
                        {answer === "yes" ? "نعم" : "لا"}
                      </button>
                    ))}
                  </div>
                </div>
                {remainingDue === "yes" ? (
                  <div className="mt-3">
                    <label className="mb-2 block text-xs font-bold text-bone/60">باقي كام؟</label>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, (floorPackage?.price ?? 0) - paid)}
                      required
                      value={floorRemaining}
                      onChange={(e) => setRemainingOverride(e.target.value)}
                      className="field text-center font-black tabular-nums text-gold-300"
                    />
                    <p className="mt-1 text-[10px] text-bone/40">
                      المبلغ محسوب تلقائياً: سعر الباقة ناقص المبلغ المدفوع، ويمكنك تعديله.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.05] px-3 py-2 text-[11px] font-bold text-emerald-200">
                    لا يوجد مبلغ متبقٍ.
                  </p>
                )}
              </fieldset>
            )}

            {trainingType === "online" && (
            <>
            {/* الباقة */}
            <fieldset>
              <legend className="mb-4 flex items-center gap-2.5 text-base font-black sm:mb-5 sm:gap-3 sm:text-lg">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs text-gold-300 sm:h-9 sm:w-9 sm:text-sm">3</span>
                اختر باقتك
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {PACKAGE_OPTIONS.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setPackageId(pkg.id)}
                    className={`rounded-2xl border p-5 text-start transition-all duration-300 ${
                      packageId === pkg.id
                        ? "border-gold-500 bg-gold-500/10 shadow-[0_15px_40px_-18px_rgba(217,164,65,0.6)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25"
                    }`}
                  >
                    <span className="block text-sm font-black text-bone">{pkg.title}</span>
                    <span className="mt-1 block text-[11px] text-bone/45">{pkg.duration}</span>
                    <span className="mt-3 block text-2xl font-black text-gold-300">
                      {pkg.price.toLocaleString("ar-EG")}
                      <span className="mr-1 text-xs font-bold text-bone/45">ج.م</span>
                    </span>
                  </button>
                ))}
              </div>
              <input type="hidden" name="packageId" value={packageId} />
            </fieldset>

            {/* الدفع */}
            <fieldset>
              <legend className="mb-4 flex items-center gap-2.5 text-base font-black sm:mb-5 sm:gap-3 sm:text-lg">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs text-gold-300 sm:h-9 sm:w-9 sm:text-sm">4</span>
                وسيلة الدفع
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("instapay")}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-all duration-300 sm:items-center sm:gap-4 sm:p-5 ${
                    paymentMethod === "instapay"
                      ? "border-gold-500 bg-gold-500/10"
                      : "border-white/10 bg-white/[0.02] hover:border-white/25"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 bg-gradient-to-br from-purple-500/30 to-fuchsia-500/20 text-fuchsia-200">
                    <Smartphone size={22} />
                  </span>
                  <span>
                    <span className="block text-sm font-black">InstaPay</span>
                    <span className="mt-0.5 block text-[11px] text-bone/45">تحويل فوري من أي بنك أو محفظة</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("vodafone")}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-all duration-300 sm:items-center sm:gap-4 sm:p-5 ${
                    paymentMethod === "vodafone"
                      ? "border-gold-500 bg-gold-500/10"
                      : "border-white/10 bg-white/[0.02] hover:border-white/25"
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-red-500/30 to-rose-500/20 text-red-200 sm:h-12 sm:w-12">
                    <Smartphone size={22} />
                  </span>
                  <span>
                    <span className="block text-sm font-black">فودافون كاش</span>
                    <span className="mt-0.5 block text-[11px] text-bone/45">ادفع من أقرب منفذ أو التطبيق</span>
                  </span>
                </button>
              </div>

              <div className="mt-4 rounded-2xl border border-gold-500/30 bg-gold-500/[0.07] px-5 py-4">
                <div className="text-xs font-black text-gold-300">{PAYMENT_INFO[paymentMethod].title}</div>
                {PAYMENT_INFO[paymentMethod].lines.map((line) => (
                  <div key={line} className="mt-1.5 text-xs font-semibold leading-6 text-bone/70" dir="auto">
                    {line}
                  </div>
                ))}
                <div className="mt-2 text-[11px] text-bone/45">
                  المبلغ المطلوب:{" "}
                  <span className="font-black text-gold-300">
                    {selectedPackage?.price.toLocaleString("ar-EG")} ج.م
                  </span>{" "}
                  — {selectedPackage?.title}
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-xs font-bold text-bone/60">
                  رقم العملية / الرقم المرجعي للتحويل (اختياري لكن يُسرّع التفعيل)
                </label>
                <input name="paymentReference" className="field" placeholder="مثال: 123456789012" />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ["فودافون كاش", INSTAPAY_NUMBER],
                  ["إنستا باي", VODAFONE_CASH_NUMBER],
                ].map(([label, number]) => (
                  <div key={label} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3">
                    <span className="text-[11px] font-black">{label}</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(number)}
                      className="rounded-full border border-gold-500/30 px-3 py-1.5 text-[11px] font-black text-gold-300"
                    >
                      نسخ {number}
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <label className="mb-2 block text-xs font-bold text-bone/60">رفع صورة وصل التحويل *</label>
                {paymentReceiptPreview ? (
                  <div className="relative overflow-hidden rounded-2xl border border-gold-500/30">
                    <img src={paymentReceiptPreview} alt="معاينة وصل التحويل" className="max-h-72 w-full object-contain" />
                    <button type="button" onClick={() => { setPaymentReceipt(null); setPaymentReceiptPreview(null); }} className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-coal-950/80 text-bone">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <label className="grid min-h-32 cursor-pointer place-items-center rounded-2xl border border-dashed border-white/20 bg-white/[0.02] text-[11px] font-bold text-bone/50">
                    اختر صورة وصل التحويل
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                      const file=e.target.files?.[0] ?? null;
                      setPaymentReceipt(file);
                      setPaymentReceiptPreview(file ? URL.createObjectURL(file) : null);
                    }} />
                  </label>
                )}
              </div>
              <input type="hidden" name="paymentMethod" value={paymentMethod} />
            </fieldset>
            </>
            )}

            <fieldset>
              <legend className="mb-4 text-base font-black sm:text-lg">
                التاريخ الطبي والأمراض المزمنة
              </legend>
              <label className="mb-3 block text-xs font-bold text-bone/60">
                هل تعاني من أي أمراض مزمنة (مثل الضغط أو السكر)؟
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["yes", "no"] as const).map((answer) => (
                  <button
                    key={answer}
                    type="button"
                    onClick={() => setHasChronicCondition(answer)}
                    className={`rounded-xl border py-3 text-xs font-black transition ${
                      hasChronicCondition === answer
                        ? "border-gold-500 bg-gold-500/15 text-gold-300"
                        : "border-white/10 text-bone/55"
                    }`}
                  >
                    {answer === "yes" ? "نعم" : "لا"}
                  </button>
                ))}
              </div>
              {hasChronicCondition === "yes" && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold text-bone/60">
                      المرض المزمن *
                    </label>
                    <input name="chronicDisease" required className="field" placeholder="مثال: الضغط أو السكر" />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-bold text-bone/60">
                      نوع السكر (إن وجد)
                    </label>
                    <select name="diabetesType" className="field" defaultValue="">
                      <option value="">لا ينطبق</option>
                      <option value="type1">النوع الأول</option>
                      <option value="type2">النوع الثاني</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-bold text-bone/60">
                      الأدوية التي تتناولها بالضبط *
                    </label>
                    <textarea name="medications" required rows={2} className="field resize-none" />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-bold text-bone/60">
                      منذ متى تعاني من المرض؟ *
                    </label>
                    <input name="diagnosisDuration" required className="field" placeholder="مثال: منذ 2020" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-xs font-bold text-bone/60">
                      رقم الطبيب المعالج المتابع معه *
                    </label>
                    <input name="doctorPhone" required className="field" dir="ltr" type="tel" />
                  </div>
                </div>
              )}
            </fieldset>

            {/* ملاحظات */}
            <div>
              <label className="mb-2 block text-xs font-bold text-bone/60">
                ملاحظات صحية أو إصابات سابقة (اختياري)
              </label>
              <textarea
                name="notes"
                rows={3}
                className="field resize-none"
                placeholder="أي تفاصيل تساعد الكابتن في تصميم برنامج آمن لك…"
              />
            </div>

            {status === "error" && (
              <div className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              className="btn-shine flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-l from-gold-300 via-gold-400 to-gold-600 py-4.5 text-lg font-black text-coal-950 shadow-[0_20px_45px_-12px_rgba(217,164,65,0.75)] transition-transform duration-300 hover:scale-[1.015] active:scale-95 disabled:opacity-60"
            >
              {status === "sending" ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  {isEnglish ? "Submitting registration…" : "جارٍ حفظ التسجيل…"}
                </>
              ) : (
                <>
                  {isEnglish
                    ? trainingType === "floor" ? "Confirm gym registration" : "Submit online registration"
                    : trainingType === "floor" ? "تأكيد اشتراك Floor" : "إرسال طلب الاشتراك"}
                  {trainingType === "floor" && floorPackage ? (
                    <span className="rounded-full bg-coal-950/15 px-3 py-1 text-xs">
                      متبقي {floorRemaining.toLocaleString("ar-EG")} ج.م
                    </span>
                  ) : selectedPackage && (
                    <span className="rounded-full bg-coal-950/15 px-3 py-1 text-xs">
                      {selectedPackage.price.toLocaleString("ar-EG")} ج.م
                    </span>
                  )}
                </>
              )}
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
