"use client";

import { INTAKE_GOAL_LABELS, ACTIVITY_LABELS, type ActivityKey, type IntakeGoal } from "@/lib/calories";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  Check,
  ClipboardList,
  Dumbbell,
  Loader2,
  RotateCcw,
  Salad,
  User,
} from "lucide-react";
import { useState } from "react";
import { compressImage, readAsDataUrl } from "@/lib/image";

const STEPS = [
  { title: "البيانات الأساسية", desc: "الاسم والهاتف والسن والقياسات" },
  { title: "هدفك ونمط حياتك", desc: "الهدف وأيام التمرين والنشاط اليومي" },
  { title: "التقييم الطبي والتفضيلات", desc: "الإصابات والأكل المفضّل — نسألك لأسباب مهمة" },
];

export default function IntakeForm() {
  const [step, setStep] = useState(1);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: number; message: string } | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState<IntakeGoal>("cut");
  const [trainingDays, setTrainingDays] = useState("4");
  const [activityLevel, setActivityLevel] = useState<ActivityKey>("moderate");
  const [neat, setNeat] = useState("30");
  const [injuries, setInjuries] = useState("");
  const [dietPreferences, setDietPreferences] = useState("");
  const [trainingType, setTrainingType] = useState<"floor"|"online">("floor");
  const [inbodyFile, setInbodyFile] = useState<File | null>(null);
  const [frontPhoto, setFrontPhoto] = useState<File | null>(null);
  const [sidePhoto, setSidePhoto] = useState<File | null>(null);
  const [backPhoto, setBackPhoto] = useState<File | null>(null);
  const [floorPackageId, setFloorPackageId] = useState<"starter"|"transform"|"elite">("starter");
  const [paidAmount, setPaidAmount] = useState("");
  const floorPrice = floorPackageId === "starter" ? 499 : floorPackageId === "transform" ? 1350 : 2600;
  const remainingAmount = Math.max(0, floorPrice - (Number(paidAmount) || 0));

  const step1Valid = name.length >= 2 && phone.length >= 8 && Number(age) >= 15 && Number(age) <= 100 && Number(height) >= 120 && Number(weight) >= 20;
  const step2Valid = Number(trainingDays) >= 1 && Number(trainingDays) <= 7;

  async function submit() {
    setSending(true);
    setError("");
    try {
      if (trainingType === "floor" && (!inbodyFile || !frontPhoto || !sidePhoto || !backPhoto)) {
        setError("تسجيل Floor يتطلب صورة InBody و3 صور للجسم بوضوح");
        setSending(false);
        return;
      }
      async function fileData(file: File | null) {
        if (!file) return null;
        if (file.type === "application/pdf") return readAsDataUrl(file);
        try { return await compressImage(file, 1100, 0.78); } catch { return readAsDataUrl(file); }
      }
      const [inbodyFileData, frontPhotoData, sidePhotoData, backPhotoData] = await Promise.all([
        fileData(inbodyFile), fileData(frontPhoto), fileData(sidePhoto), fileData(backPhoto),
      ]);
      const res = await fetch("/api/intakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, phone, age: Number(age), gender,
          height: Number(height), weight: Number(weight),
          goal, trainingDays: Number(trainingDays), activityLevel,
          neat: Number(neat) || 0, injuries, dietPreferences,
          trainingType,
          inbodyFile: inbodyFileData,
          frontPhoto: frontPhotoData,
          sidePhoto: sidePhotoData,
          backPhoto: backPhotoData,
          paidAmount,
          remainingAmount,
          remainingDue: remainingAmount > 0,
          floorPackageId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "تعذّر إرسال التسجيل");
        return;
      }
      setDone({ id: json.data.id, message: json.message });
    } catch {
      setError("تعذّر الاتصال بالخادم — تحقق من الإنترنت");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl rounded-[2rem] border border-gold-500/30 bg-coal-900/80 p-8 text-center backdrop-blur-xl sm:p-12">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold-500/15 text-gold-300 shadow-[0_0_50px_-10px_rgba(217,164,65,0.6)]">
          <BadgeCheck size={40} />
        </span>
        <h1 className="mt-7 text-2xl font-black leading-relaxed">{done.message}</h1>
        <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-xs font-bold text-bone/50">رقم المتدرب الخاص بك (احتفظ به لدخول بوابتك)</p>
          <p className="mt-2 text-5xl font-black text-gold-300 tabular-nums" dir="ltr">#{done.id}</p>
          <p className="mt-3 text-[11px] leading-6 text-bone/45">
            استخدمه مع رقم هاتفك في صفحة «بوابة العميل» لعرض خطتك ومتابعتك لاحقاً.
          </p>
        </div>
        <a
          href="/dashboard"
          className="btn-shine mt-7 inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-7 py-3.5 text-sm font-black text-coal-950"
        >
          الدخول لبوابة العميل
        </a>
        <button
          onClick={() => setDone(null)}
          className="mr-3 inline-flex items-center gap-2 rounded-full border border-white/15 px-7 py-3.5 text-sm font-black text-bone/60 transition hover:text-gold-300"
        >
          <RotateCcw size={15} />
          تسجيل متدرب آخر
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* شريط الخطوات */}
      <div className="mb-8 grid grid-cols-3 gap-2 sm:gap-3">
        {STEPS.map((s, i) => (
          <div
            key={s.title}
            className={`rounded-2xl border px-3 py-3 text-center transition sm:px-4 ${
              step === i + 1
                ? "border-gold-500 bg-gold-500/10"
                : step > i + 1
                  ? "border-emerald-400/30 bg-emerald-500/5"
                  : "border-white/10 bg-white/[0.02]"
            }`}
          >
            <span
              className={`mx-auto grid h-7 w-7 place-items-center rounded-full text-[11px] font-black ${
                step > i + 1 ? "bg-emerald-500/20 text-emerald-300" : step === i + 1 ? "bg-gold-500 text-coal-950" : "bg-white/10 text-bone/45"
              }`}
            >
              {step > i + 1 ? <Check size={13} /> : i + 1}
            </span>
            <p className="mt-1.5 text-[10px] font-black leading-4 sm:text-[11px]">{s.title}</p>
            <p className="mt-0.5 hidden text-[9px] leading-4 text-bone/40 sm:block">{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[2rem] border border-white/10 bg-coal-900/70 p-5 backdrop-blur-xl sm:p-8">
        {/* الخطوة 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2.5 text-lg font-black">
              <User size={19} className="text-gold-400" />
              بياناتك الأساسية
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">الاسم الكامل *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="مثال: أحمد محمد" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">رقم الواتساب *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="field" dir="ltr" placeholder="01xxxxxxxxx" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">السن *</label>
                <input required type="number" min={15} max={100} value={age} onChange={(e) => setAge(e.target.value)} className="field" placeholder="25" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">النوع *</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["male", "female"] as const).map((g) => (
                    <button key={g} type="button" onClick={() => setGender(g)}
                      className={`rounded-xl border py-3 text-sm font-bold transition ${gender === g ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55"}`}>
                      {g === "male" ? "ذكر" : "أنثى"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">نوع المتابعة *</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {([
                    ["floor","Floor داخل الجيم"],
                    ["online","أونلاين"],
                  ] as const).map(([key,label]) => (
                    <button key={key} type="button" onClick={() => setTrainingType(key)}
                      className={`rounded-xl border py-3 text-sm font-black transition ${trainingType === key ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">الطول (سم) *</label>
                <input required type="number" min={120} max={230} value={height} onChange={(e) => setHeight(e.target.value)} className="field" placeholder="178" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">الوزن (كجم) *</label>
                <input required type="number" step="0.1" min={20} max={300} value={weight} onChange={(e) => setWeight(e.target.value)} className="field" placeholder="85" />
              </div>
            </div>
            <button
              onClick={() => step1Valid && setStep(2)}
              disabled={!step1Valid}
              className="btn-shine flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-50"
            >
              التالي — الهدف والنشاط
            </button>
          </div>
        )}

        {/* الخطوة 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="flex items-center gap-2.5 text-lg font-black">
              <Dumbbell size={19} className="text-gold-400" />
              هدفك ونمط حياتك
            </h2>

            <div>
              <label className="mb-2 block text-[11px] font-bold text-bone/60">هدفك الرئيسي *</label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(Object.keys(INTAKE_GOAL_LABELS) as IntakeGoal[]).map((g) => (
                  <button key={g} type="button" onClick={() => setGoal(g)}
                    className={`rounded-2xl border p-4 text-start transition ${goal === g ? "border-gold-500 bg-gold-500/15" : "border-white/10 hover:border-white/25"}`}>
                    <span className={`block text-sm font-black ${goal === g ? "text-gold-300" : "text-bone/75"}`}>{INTAKE_GOAL_LABELS[g].split(" — ")[0]}</span>
                    <span className="mt-1 block text-[10px] font-bold text-bone/45">{INTAKE_GOAL_LABELS[g].split(" — ")[1] ?? ""}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-bone/60">
                  <CalendarDays size={13} className="text-gold-400" />
                  أيام التمرين المتاحة أسبوعياً *
                </label>
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <button key={d} type="button" onClick={() => setTrainingDays(String(d))}
                      className={`rounded-xl border py-3 text-sm font-black transition tabular-nums ${trainingDays === String(d) ? "border-gold-500 bg-gold-500 text-coal-950" : "border-white/10 text-bone/60"}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-2 block text-[11px] font-bold text-bone/60">مستوى النشاط اليومي *</label>
                <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value as ActivityKey)} className="field">
                  {Object.entries(ACTIVITY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold text-bone/60">
                نشاطك اليومي غير الرياضي (NEAT) — دقائق المشي/الحركة خارج التمرين
              </label>
              <div className="flex items-center gap-3">
                <input type="range" min={0} max={180} step={15} value={neat} onChange={(e) => setNeat(e.target.value)} className="flex-1 accent-gold-500" />
                <span className="min-w-16 rounded-xl bg-gold-500/15 px-3 py-2 text-center text-sm font-black text-gold-300 tabular-nums">
                  {neat} د
                </span>
              </div>
              <p className="mt-1.5 text-[10px] text-bone/40">
                مثال: موظف يمشي 45 دقيقة يومياً — يزيد من حرقة جسمك اليومية تلقائياً.
              </p>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="rounded-full border border-white/15 px-6 py-3.5 text-sm font-black text-bone/60 transition hover:text-gold-300">
                السابق
              </button>
              <button onClick={() => step2Valid && setStep(3)} disabled={!step2Valid}
                className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-50">
                التالي — التقييم الطبي
              </button>
            </div>
          </div>
        )}

        {/* الخطوة 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="flex items-center gap-2.5 text-lg font-black">
              <Salad size={19} className="text-gold-400" />
              التقييم الطبي والتفضيلات الغذائية
            </h2>

            <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/[0.07] px-4 py-3.5">
              <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-300" />
              <p className="text-[11px] font-semibold leading-6 text-amber-200/90">
                الإصابات والأمراض المزمنة تؤثر على برنامجك — اذكرها بصدق ليصمّم الكابتن برنامجاً آمناً عليك.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-bone/60">هل لديك إصابات أو مشاكل صحية؟ (اختياري)</label>
              <textarea rows={3} value={injuries} onChange={(e) => setInjuries(e.target.value)}
                className="field resize-none"
                placeholder="مثال: إصابة سابقة في الركبة — التهاب في الكتف الأيمن — سكري نوع 2…" />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold text-bone/60">التفضيلات الغذائية (اختياري)</label>
              <textarea rows={3} value={dietPreferences} onChange={(e) => setDietPreferences(e.target.value)}
                className="field resize-none"
                placeholder="مثال: أكل نباتي جزئياً — لا أكل مأكولات بحرية — أحب الفول والفراخ…" />
            </div>

            {trainingType === "floor" && (
              <div className="space-y-3 rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-4">
                <p className="text-xs font-black text-gold-300">ملفات متدرب Floor الإلزامية</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {([
                    ["starter","باقة المتابعة الشهرية",499],
                    ["transform","باقة المتابعة 3 شهور",1350],
                    ["elite","باقة المتابعة 6 شهور",2600],
                  ] as const).map(([key,label,price]) => (
                    <button key={key} type="button" onClick={() => setFloorPackageId(key)}
                      className={`rounded-xl border p-3 text-start text-[11px] font-black ${floorPackageId === key ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/60"}`}>
                      {label}<span className="mt-1 block">{price} ج.م</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="mb-1 block text-[10px] font-bold text-bone/50">دفعت فلوس كام</span>
                    <input type="number" min={0} max={floorPrice} value={paidAmount} onChange={(e)=>setPaidAmount(e.target.value)} className="field text-center font-black" />
                  </label>
                  <label>
                    <span className="mb-1 block text-[10px] font-bold text-bone/50">باقي فلوس كام</span>
                    <input type="number" value={remainingAmount} readOnly className="field text-center font-black text-gold-300" />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold text-bone/60">نتيجة InBody *</span>
                  <input type="file" accept="image/*,application/pdf" onChange={(e)=>setInbodyFile(e.target.files?.[0] ?? null)} className="field" />
                </label>
                {([
                  ["frontPhoto","صورة أمامية",frontPhoto,setFrontPhoto],
                  ["sidePhoto","صورة جانبية",sidePhoto,setSidePhoto],
                  ["backPhoto","صورة خلفية",backPhoto,setBackPhoto],
                ] as const).map(([key,label,file,setFile]) => (
                  <label key={key} className="block">
                    <span className="mb-1.5 block text-[11px] font-bold text-bone/60">{label} *</span>
                    <input type="file" accept="image/*" onChange={(e)=>setFile(e.target.files?.[0] ?? null)} className="field" />
                  </label>
                ))}
              </div>
            )}

            {/* ملخص */}
            <div className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-5">
              <p className="text-[11px] font-black text-gold-300">ملخص بياناتك</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-[12px] sm:grid-cols-3">
                <SummaryItem label="الاسم" value={name} />
                <SummaryItem label="السن" value={`${age} سنة`} />
                <SummaryItem label="القياسات" value={`${height}سم / ${weight}كجم`} />
                <SummaryItem label="الهدف" value={INTAKE_GOAL_LABELS[goal].split(" — ")[0]} />
                <SummaryItem label="أيام التمرين" value={`${trainingDays} أيام/أسبوع`} />
                <SummaryItem label="NEAT" value={`${neat} دقيقة/يوم`} />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-[11px] font-bold text-red-200">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep(2)} className="rounded-full border border-white/15 px-6 py-3.5 text-sm font-black text-bone/60 transition hover:text-gold-300">
                السابق
              </button>
              <button onClick={submit} disabled={sending}
                className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 disabled:opacity-60">
                {sending ? <Loader2 size={16} className="animate-spin" /> : <ClipboardList size={16} />}
                {sending ? "جارٍ إرسال التسجيل…" : "إرسال التسجيل — يبدأ الكابتن إعداد خطتك"}
              </button>
            </div>
            <p className="text-center text-[10px] leading-5 text-bone/35">
              بالإرسال توافق على استخدام بياناتك لإعداد خطتك التدريبية فقط — بياناتك سرية.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="block text-[10px] font-bold text-bone/40">{label}</span>
      <span className="block font-black text-bone">{value || "—"}</span>
    </div>
  );
}
