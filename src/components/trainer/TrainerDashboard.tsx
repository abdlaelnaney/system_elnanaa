"use client";

import type { CheckinRow, IntakeRow } from "@/db/schema";
import { INTAKE_GOAL_LABELS, type IntakeGoal } from "@/lib/calories";
import { resolveUpload } from "@/lib/plans";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Dumbbell,
  Flame,
  ImagePlus,
  ImageIcon,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Mail,
  LogOut,
  RefreshCw,
  Reply,
  Search,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LogoMark } from "../Header";
import ClientRequests from "../coach/ClientRequests";
import CoachCalculator, { type CalcPrefill, type DietContext } from "../coach/CoachCalculator";
import DietBuilder from "../coach/DietBuilder";
import ExercisesLibrary from "../coach/ExercisesLibrary";
import FoodsLibrary from "../coach/FoodsLibrary";
import HeroManager from "../coach/HeroManager";
import PlansView from "../coach/PlansView";
import RecipesManager from "../coach/RecipesManager";
import TransformationsManager from "../coach/TransformationsManager";
import WorkoutBuilder from "../coach/WorkoutBuilder";
import { CoachBadge, LoadingGrid } from "../coach/ui";

type Section =
  | "overview"
  | "clients"
  | "checkins"
  | "calculator"
  | "plans"
  | "requests"
  | "foods"
  | "exercises"
  | "recipes"
  | "transformations"
  | "settings"
  | "hero";

const NAV: { id: Section; label: string; icon: typeof BarChart3 }[] = [
  { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
  { id: "clients", label: "المتدربون", icon: Users },
  { id: "checkins", label: "المتابعات", icon: ClipboardList },
  { id: "calculator", label: "حاسبة السعرات", icon: Flame },
  { id: "plans", label: "الخطط المحفوظة", icon: UtensilsCrossed },
  { id: "requests", label: "طلبات الاشتراك", icon: CheckCircle2 },
  { id: "foods", label: "مكتبة الأغذية", icon: UtensilsCrossed },
  { id: "exercises", label: "مكتبة التمارين", icon: Dumbbell },
  { id: "recipes", label: "كتاب الوصفات", icon: BookOpen },
  { id: "transformations", label: "التحوّلات", icon: ImagePlus },
  { id: "settings", label: "كلمة السر", icon: KeyRound },
  { id: "hero", label: "صورة الواجهة", icon: ImageIcon },
];

const STATUS_META: Record<string, { label: string; classes: string }> = {
  new: { label: "جديد", classes: "border-sky-400/40 bg-sky-500/10 text-sky-200" },
  reviewing: { label: "قيد المراجعة", classes: "border-yellow-400/40 bg-yellow-500/10 text-yellow-200" },
  active: { label: "نشط", classes: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" },
  paused: { label: "متوقف", classes: "border-white/20 bg-white/5 text-bone/60" },
};

/* ======================= الصفحة الرئيسية للوحة ======================= */
export default function TrainerDashboard({ pin, onLogout }: { pin: string; onLogout: () => void }) {
  const [section, setSection] = useState<Section>("overview");
  const [dietCtx, setDietCtx] = useState<DietContext | null>(null);
  const [workoutCtx, setWorkoutCtx] = useState<{ clientName: string; dietPlanId: number | null; intakeId?: number | null } | null>(null);
  const [openFileId, setOpenFileId] = useState<number | null>(null);
  const [prefill, setPrefill] = useState<CalcPrefill | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const headers = useMemo(() => ({ "x-coach-pin": pin }), [pin]);

  function startWorkout(dietPlanId: number, clientName: string, intakeId?: number | null) {
    setWorkoutCtx({ clientName, dietPlanId, intakeId: intakeId ?? null });
    setDietCtx(null);
    setSection("plans");
  }

  const activeLabel = NAV.find((n) => n.id === section)?.label ?? "";

  /* شاشات البناء الكاملة */
  if (dietCtx) {
    return (
      <Frame headers={headers} onLogout={onLogout} onNavigate={(s) => { setDietCtx(null); setWorkoutCtx(null); setSection(s); }}
        activeLabel="بناء النظام الغذائي" refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)}>
        <DietBuilder headers={headers} context={dietCtx} onExit={() => setDietCtx(null)} onPlanSaved={startWorkout} />
      </Frame>
    );
  }
  if (workoutCtx) {
    return (
      <Frame headers={headers} onLogout={onLogout} onNavigate={(s) => { setDietCtx(null); setWorkoutCtx(null); setSection(s); }}
        activeLabel="بناء البرنامج التدريبي" refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)}>
        <WorkoutBuilder headers={headers} clientName={workoutCtx.clientName} dietPlanId={workoutCtx.dietPlanId}
          intakeId={workoutCtx.intakeId} onExit={() => setWorkoutCtx(null)} />
      </Frame>
    );
  }

  return (
    <Frame headers={headers} onLogout={onLogout} onNavigate={setSection} activeLabel={activeLabel}
      refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)}>
      {section === "overview" && (
        <OverviewPanel headers={headers} onNavigate={setSection} onOpenClient={setOpenFileId} refreshKey={refreshKey} />
      )}
      {section === "clients" && (
        <ClientsPanel headers={headers} openFileId={openFileId} onOpenFile={setOpenFileId}
          onCloseFile={() => setOpenFileId(null)} onBuildDiet={(ctx) => { setDietCtx(ctx); setSection("plans"); }} />
      )}
      {section === "checkins" && <CheckinsPanel headers={headers} />}
      {section === "calculator" && (
        <CoachCalculator
          key={prefill ? `pre-${prefill.name}` : "fresh"}
          headers={headers}
          prefill={prefill}
          onBuildDiet={(ctx) => {
            setDietCtx(ctx);
            setSection("plans");
          }}
        />
      )}
      {section === "plans" && <PlansView headers={headers} onCreateWorkout={startWorkout} />}
      {section === "requests" && (
        <ClientRequests
          headers={headers}
          onPrefill={(p) => {
            // تعبئة الحاسبة ببيانات العميل ثم الانتقال إليها
            setPrefill({ ...p });
            setDietCtx(null);
            setWorkoutCtx(null);
            setSection("calculator");
          }}
        />
      )}
      {section === "foods" && <FoodsLibrary headers={headers} />}
      {section === "exercises" && <ExercisesLibrary headers={headers} />}
      {section === "recipes" && <RecipesManager headers={headers} />}
      {section === "transformations" && <TransformationsManager headers={headers} />}
      {section === "settings" && <SettingsStub headers={headers} />}
      {section === "hero" && <HeroManager headers={headers} />}
    </Frame>
  );
}

/* ======================= نظرة عامة ======================= */
function OverviewPanel({
  headers, onNavigate, onOpenClient, refreshKey,
}: {
  headers: Record<string, string>;
  onNavigate: (s: Section) => void;
  onOpenClient: (id: number) => void;
  refreshKey: number;
}) {
  const [intakes, setIntakes] = useState<IntakeRow[]>([]);
  const [checkins, setCheckins] = useState<{ checkin: CheckinRow; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/intakes", { headers, cache: "no-store" }).then((r) => r.json()).catch(() => null),
      fetch("/api/checkins", { headers, cache: "no-store" }).then((r) => r.json()).catch(() => null),
    ]).then(([ijson, cjson]) => {
      if (ijson?.ok) setIntakes(ijson.data);
      if (cjson?.ok) setCheckins(cjson.data);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const stats = [
    { label: "إجمالي المتدربين", value: intakes.length, icon: Users, color: "text-gold-300 bg-gold-500/15" },
    { label: "جديد هذا الأسبوع", value: intakes.filter((i) => Date.now() - new Date(i.createdAt).getTime() < 7 * 864e5).length, icon: ClipboardList, color: "text-sky-300 bg-sky-500/15" },
    { label: "نشط", value: intakes.filter((i) => i.status === "active").length, icon: CheckCircle2, color: "text-emerald-300 bg-emerald-500/15" },
    { label: "متابعات بلا رد", value: checkins.filter((c) => !c.checkin.coachReply).length, icon: Reply, color: "text-amber-300 bg-amber-500/15" },
  ];

  const needsAttention = intakes.filter((i) => i.status === "new").slice(0, 5);

  if (loading) return <LoadingGrid count={4} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-5">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.color}`}>
              <s.icon size={19} />
            </span>
            <div className="mt-3 text-3xl font-black tabular-nums">{s.value}</div>
            <div className="mt-1 text-[11px] font-bold text-bone/45">{s.label}</div>
          </div>
        ))}
      </div>

      {/* أسرع الإجراءات */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <QuickAction icon={Flame} title="حساب سعرات جديدة" desc="ابدأ بحساب عميل جديد" onClick={() => onNavigate("calculator")} />
        <QuickAction icon={Users} title="قائمة المتدربين" desc="فتح ملف وتعديل خطط" onClick={() => onNavigate("clients")} />
        <QuickAction icon={Reply} title="الرد على المتابعات" desc={`${checkins.filter((c) => !c.checkin.coachReply).length} متابعة في الانتظار`} onClick={() => onNavigate("checkins")} />
      </div>

      {/* طلبات جديدة */}
      <div className="rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-5 sm:p-6">
        <h2 className="flex items-center justify-between text-base font-black">
          <span className="flex items-center gap-2.5">
            <Users size={18} className="text-gold-400" />
            أحدث المتدربين
          </span>
          <button onClick={() => onNavigate("clients")} className="text-[11px] font-black text-gold-300 hover:underline">
            عرض الكل ←
          </button>
        </h2>
        {intakes.length === 0 ? (
          <div className="mt-4 grid place-items-center rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
            <Users size={26} className="text-gold-400/50" />
            <p className="mt-3 text-[11px] font-semibold leading-6 text-bone/45">
              لا يوجد متدربون بعد — عند إرسال أول استبيان ستظهر بياناته هنا فوراً.
              <br />
              <a href="/intake" className="mt-1 inline-block font-black text-gold-300 underline underline-offset-2">
                افتح نموذج الاستبيان للتجربة ←
              </a>
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {needsAttention.map((intake) => {
              const meta = STATUS_META[intake.status] ?? STATUS_META.new;
              return (
                <button key={intake.id} onClick={() => onOpenClient(intake.id)}
                  className="flex w-full flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-start transition hover:border-gold-500/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs font-black text-gold-300">
                    #{intake.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold">{intake.name}</span>
                    <span className="mt-0.5 block text-[10px] font-bold text-bone/45">
                      {INTAKE_GOAL_LABELS[intake.goal as IntakeGoal]?.split(" — ")[0] ?? intake.goal} • {intake.trainingDays} أيام تدريب • {Math.round(intake.targetCalories)} سعر
                    </span>
                  </span>
                  <CoachBadge tone={intake.status === "active" ? "green" : intake.status === "new" ? "gold" : "gray"}>
                    {meta.label}
                  </CoachBadge>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function QuickAction({ icon: Icon, title, desc, onClick }: {
  icon: typeof Flame; title: string; desc: string; onClick: () => void;
}) {
  return (
    <button onClick={onClick}
      className="group flex items-center gap-4 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-5 text-start transition hover:border-gold-500/40 hover:bg-coal-900">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300 transition group-hover:bg-gold-500 group-hover:text-coal-950">
        <Icon size={20} />
      </span>
      <span>
        <span className="block text-sm font-black">{title}</span>
        <span className="mt-0.5 block text-[11px] font-bold text-bone/45">{desc}</span>
      </span>
    </button>
  );
}

/* ======================= قائمة المتدربين + ملف المتدرب ======================= */
function ClientsPanel({
  headers, openFileId, onOpenFile, onCloseFile, onBuildDiet,
}: {
  headers: Record<string, string>;
  openFileId: number | null;
  onOpenFile: (id: number) => void;
  onCloseFile: () => void;
  onBuildDiet: (ctx: DietContext) => void;
}) {
  const [intakes, setIntakes] = useState<IntakeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/intakes", { headers, cache: "no-store" });
      const json = await res.json();
      if (json.ok) setIntakes(json.data);
    } catch { /* تجاهل */ } finally { setLoading(false); }
  }, [headers]);

  useEffect(() => { load(); }, [load]);

  const filtered = intakes.filter((i) => {
    if (statusFilter !== "all" && i.status !== statusFilter) return false;
    if (query.trim() && !i.name.includes(query.trim()) && !i.phone.includes(query.trim())) return false;
    return true;
  });

  if (loading) return <LoadingGrid count={4} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-56">
          <Search size={15} className="absolute right-4 top-1/2 -translate-y-1/2 text-bone/35" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} className="field pr-11" placeholder="ابحث بالاسم أو الهاتف…" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            ["all", "الكل"], ["new", "جديد"], ["reviewing", "قيد المراجعة"], ["active", "نشط"], ["paused", "متوقف"],
          ].map(([key, label]) => (
            <button key={key} onClick={() => setStatusFilter(key)}
              className={`rounded-full px-3.5 py-2 text-[11px] font-black transition ${statusFilter === key ? "bg-gold-500 text-coal-950" : "border border-white/10 text-bone/55 hover:border-gold-500/40"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="grid place-items-center rounded-[2rem] border border-dashed border-white/15 px-8 py-16 text-center">
          <Users size={28} className="text-gold-400/50" />
          <p className="mt-4 max-w-md text-sm font-semibold leading-7 text-bone/50">
            {intakes.length === 0
              ? "لا يوجد متدربون بعد — أول استبيان يُرسل من الموقع يظهر هنا تلقائياً."
              : "لا نتائج مطابقة لبحثك — جرّب كلمة أخرى."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((intake) => {
            const meta = STATUS_META[intake.status] ?? STATUS_META.new;
            return (
              <button key={intake.id} onClick={() => onOpenFile(intake.id)}
                className="group rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-5 text-start transition hover:-translate-y-1 hover:border-gold-500/40">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-xs font-black text-gold-300">
                    #{intake.id}
                  </span>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black ${meta.classes}`}>{meta.label}</span>
                </div>
                <h3 className="mt-3 text-base font-black">{intake.name}</h3>
                <p className="mt-1 text-[10px] font-bold text-bone/45" dir="ltr">{intake.phone}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                  <MiniStat label="هدف" value={INTAKE_GOAL_LABELS[intake.goal as IntakeGoal]?.split(" — ")[0] ?? "—"} />
                  <MiniStat label="سعرات" value={Math.round(intake.targetCalories)} />
                  <MiniStat label="تدريب" value={`${intake.trainingDays}أ`} />
                </div>
                <span className="mt-3 block text-[10px] font-black text-gold-400/70">فتح الملف ←</span>
              </button>
            );
          })}
        </div>
      )}

      {openFileId !== null && (
        <ClientFileModal headers={headers} intakeId={openFileId} onClose={onCloseFile} onBuildDiet={onBuildDiet} onChanged={load} />
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-white/[0.04] py-1.5">
      <div className="text-xs font-black">{value}</div>
      <div className="text-[8px] font-bold text-bone/40">{label}</div>
    </div>
  );
}

/** ملف المتدرب الكامل — استبيان + متابعات + رد + بناء خطط */
function ClientFileModal({
  headers, intakeId, onClose, onBuildDiet, onChanged,
}: {
  headers: Record<string, string>;
  intakeId: number;
  onClose: () => void;
  onBuildDiet: (ctx: DietContext) => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<{ intake: IntakeRow; checkins: CheckinRow[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyFor, setReplyFor] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  // حقول تحديد الأهداف (سعرات + ماكروز) + تفعيل الاشتراك
  const [targets, setTargets] = useState({ cal: "", pro: "", carb: "", fat: "" });
  const [savingTargets, setSavingTargets] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/intakes/${intakeId}`, { headers, cache: "no-store" });
      const json = await res.json();
      if (json.ok) setData(json.data);
    } catch { /* تجاهل */ } finally { setLoading(false); }
  }, [headers, intakeId]);

  useEffect(() => { load(); }, [load]);

  // تهيئة الحقول من بيانات المتدرب الحالية
  useEffect(() => {
    if (!data) return;
    setTargets({
      cal: String(Math.round(data.intake.targetCalories)),
      pro: String(Math.round(data.intake.targetProtein)),
      carb: String(Math.round(data.intake.targetCarbs)),
      fat: String(Math.round(data.intake.targetFats)),
    });
  }, [data]);

  function updateTarget(key: "cal" | "pro" | "carb" | "fat", value: string) {
    setTargets((current) => {
      const next = { ...current, [key]: value };
      if (key === "cal" || key === "pro" || key === "fat") {
        const cal = Number(next.cal) || 0;
        const pro = Number(next.pro) || 0;
        const fat = Number(next.fat) || 0;
        const carbs = Math.max(0, (cal - pro * 4 - fat * 9) / 4);
        next.carb = String(Math.round(carbs * 10) / 10);
      }
      return next;
    });
  }

  /** حفظ الأهداف وتفعيل الاشتراك — يفتح مكتبي الأكل والوصفات للعميل فوراً */
  async function saveTargets(activate: boolean) {
    const cal = Number(targets.cal), pro = Number(targets.pro);
    const carb = Number(targets.carb), fat = Number(targets.fat);
    if (![cal, pro, carb, fat].every((n) => Number.isFinite(n) && n >= 0)) {
      setNotice("⚠️ أرقام غير صحيحة في الأهداف");
      return;
    }
    setSavingTargets(true);
    try {
      const res = await fetch(`/api/intakes/${intakeId}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          targetCalories: cal, targetProtein: pro, targetCarbs: carb, targetFats: fat,
          ...(activate ? { status: "active" } : {}),
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setNotice(`❌ ${json.error ?? "تعذّر الحفظ"}`);
        return;
      }
      setNotice(activate
        ? "✅ حُفظت الأهداف وفُعّل الاشتراك — مكتبة الأكل وكتاب الوصفات مفتوحان للعميل الآن"
        : "✅ حُفظت الأهداف (السعرات والماكروز)");
      await load();
      onChanged();
      setTimeout(() => setNotice(""), 4000);
    } finally {
      setSavingTargets(false);
    }
  }

  async function setStatus(status: string) {
    await fetch(`/api/intakes/${intakeId}`, {
      method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
    onChanged();
    setNotice("✓ تم تحديث حالة المتدرب");
    setTimeout(() => setNotice(""), 2500);
  }

  async function sendReply(checkinId: number) {
    setSaving(true);
    try {
      const res = await fetch(`/api/checkins/${checkinId}`, {
        method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ coachReply: replyText }),
      });
      const json = await res.json();
      if (json.ok) {
        setReplyFor(null);
        setReplyText("");
        setNotice("✓ تم إرسال الرد للمتدرب");
        setTimeout(() => setNotice(""), 2500);
        await load();
      }
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto overscroll-contain bg-coal-950/85 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}>
      <div className="modal-sheet my-4 w-full max-w-3xl rounded-[1.5rem] border border-gold-500/25 bg-coal-900 p-5 sm:my-6 sm:rounded-[1.75rem] sm:p-7"
        onClick={(e) => e.stopPropagation()}>
        {loading ? (
          <div className="grid place-items-center py-20"><Loader2 size={24} className="animate-spin text-gold-400" /></div>
        ) : !data ? (
          <p className="py-16 text-center text-sm text-bone/50">تعذّر تحميل الملف</p>
        ) : (
          <>
            {/* رأس الملف */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-black tracking-widest text-gold-400">ملف المتدرب #{data.intake.id}</span>
                <h2 className="mt-1 text-2xl font-black">{data.intake.name}</h2>
                <p className="mt-1 text-[11px] font-bold text-bone/50" dir="ltr">{data.intake.phone}</p>
              </div>
              <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 text-bone/60 transition hover:text-bone">
                <ArrowLeft size={17} />
              </button>
            </div>

            {notice && (
              <div className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-[11px] font-black text-emerald-200">{notice}</div>
            )}

            {/* إجابات الاستبيان */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-xs font-black text-gold-300">إجابات الاستبيان</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-3 lg:grid-cols-4">
                <Field label="السن" value={`${data.intake.age} سنة`} />
                <Field label="النوع" value={data.intake.gender === "male" ? "ذكر" : "أنثى"} />
                <Field label="الطول" value={`${data.intake.height} سم`} />
                <Field label="الوزن" value={`${data.intake.weight} كجم`} />
                <Field label="الهدف" value={INTAKE_GOAL_LABELS[data.intake.goal as IntakeGoal]?.split(" — ")[0] ?? data.intake.goal} />
                <Field label="أيام التدريب" value={`${data.intake.trainingDays} / أسبوع`} />
                <Field label="NEAT" value={`${data.intake.neat} دقيقة/يوم`} />
                <Field label="الحالة" value={STATUS_META[data.intake.status]?.label ?? data.intake.status} />
              </div>
              {data.intake.injuries && (
                <p className="mt-3 rounded-xl bg-amber-500/[0.07] px-3.5 py-2.5 text-[11px] leading-6 text-amber-200/90">
                  <span className="font-black">الإصابات:</span> {data.intake.injuries}
                </p>
              )}
              {data.intake.dietPreferences && (
                <p className="mt-2 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-[11px] leading-6 text-bone/65">
                  <span className="font-black text-gold-300">التفضيلات:</span> {data.intake.dietPreferences}
                </p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-[11px] sm:grid-cols-4">
                <Field label="نوع التدريب" value={data.intake.trainingType === "online" ? "أونلاين" : "Floor داخل الجيم"} />
                {data.intake.trainingType === "floor" && (
                  <>
                    <Field label="باقة Floor" value={
                      data.intake.floorPackageId === "elite" ? "باقة المتابعة 6 شهور"
                        : data.intake.floorPackageId === "transform" ? "باقة المتابعة 3 شهور"
                          : "باقة المتابعة الشهرية"
                    } />
                    <Field label="المدفوع في الجيم" value={`${data.intake.paidAmount ?? 0} ج.م`} />
                    <Field label="المبلغ المتبقي" value={`${data.intake.remainingAmount ?? 0} ج.م`} />
                  </>
                )}
                {data.intake.inbodyFile && (
                  <Field label="نتيجة InBody" value="مرفوعة" />
                )}
                {(["frontPhoto","sidePhoto","backPhoto"] as const).map((key, i) => (
                  <Field key={key} label={["صورة أمامية","صورة جانبية","صورة خلفية"][i]} value={data.intake[key] ? "مرفوعة" : "غير مرفوعة"} />
                ))}
              </div>
              {(data.intake.inbodyFile || data.intake.frontPhoto || data.intake.sidePhoto || data.intake.backPhoto) && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {([
                    ["inbodyFile","InBody"],
                    ["frontPhoto","أمامية"],
                    ["sidePhoto","جانبية"],
                    ["backPhoto","خلفية"],
                  ] as const).map(([key,label]) => data.intake[key] ? (
                    <a key={key} href={resolveUpload(data.intake[key]!)} target="_blank" rel="noreferrer"
                      className="overflow-hidden rounded-xl border border-white/10">
                      {data.intake[key]!.startsWith("data:image") ? (
                        <img src={resolveUpload(data.intake[key]!)} alt={label} className="aspect-square w-full object-cover" />
                      ) : (
                        <div className="grid aspect-square place-items-center text-[10px] font-black text-gold-300">{label}</div>
                      )}
                    </a>
                  ) : null)}
                </div>
              )}
            </div>

            {/* الحسابات */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Card label="BMR" value={Math.round(data.intake.bmr)} />
              <Card label="TDEE" value={Math.round(data.intake.tdee)} />
              <Card label="السعرات المستهدفة" value={Math.round(data.intake.targetCalories)} highlight />
              <Card label="بروتين/كارب/دهون" value={`${Math.round(data.intake.targetProtein)}/${Math.round(data.intake.targetCarbs)}/${Math.round(data.intake.targetFats)}`} small />
            </div>

            {/* ══ تحديد الأهداف وتفعيل الاشتراك ══ */}
            <div className="mt-4 rounded-2xl border border-gold-500/30 bg-gold-500/[0.06] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-black text-gold-300">تحديد الأهداف اليومية (تفتح المكتبات للعميل)</h3>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${
                  data.intake.targetsConfirmed
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}>
                  {data.intake.targetsConfirmed ? "✓ الأهداف محددة" : "⚠ الأهداف غير محددة"}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {([
                  ["cal", "السعرات/يوم", "2200"],
                  ["pro", "بروتين (جم)", "180"],
                  ["carb", "كربوهيدرات (جم)", "220"],
                  ["fat", "دهون (جم)", "65"],
                ] as const).map(([key, label, ph]) => (
                  <div key={key}>
                    <label className="mb-1 block text-center text-[10px] font-bold text-bone/45">{label}</label>
                    <input
                      type="number" min={0} value={targets[key]}
                      onChange={(e) => updateTarget(key, e.target.value)}
                      className="field text-center font-black tabular-nums"
                      placeholder={ph}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <button onClick={() => saveTargets(false)} disabled={savingTargets}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-3 text-[11px] font-black text-bone/65 transition hover:border-gold-500/40 hover:text-gold-300 disabled:opacity-50">
                  {savingTargets ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  حفظ الأهداف فقط
                </button>
                <button onClick={() => saveTargets(true)} disabled={savingTargets}
                  className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-5 py-3 text-[11px] font-black text-coal-950 disabled:opacity-50">
                  {savingTargets ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                  حفظ الأهداف وتفعيل الاشتراك
                </button>
              </div>
            </div>

            {/* إجراءات */}
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button onClick={() => onBuildDiet({
                clientName: data.intake.name,
                calculationId: null,
                intakeId: data.intake.id,
                targetCalories: Math.round(data.intake.targetCalories),
                targetProtein: Math.round(data.intake.targetProtein),
                targetCarbs: Math.round(data.intake.targetCarbs),
                targetFats: Math.round(data.intake.targetFats),
              })}
                className="btn-shine inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-6 py-3 text-xs font-black text-coal-950 sm:flex-none">
                <UtensilsCrossed size={14} />
                بناء نظام غذائي
              </button>
              {(["reviewing", "active", "paused"] as const).map((st) => (
                <button key={st} onClick={() => setStatus(st)}
                  className={`rounded-full border px-4 py-3 text-[11px] font-black transition ${data.intake.status === st ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55 hover:border-gold-500/40"}`}>
                  {STATUS_META[st].label}
                </button>
              ))}
            </div>

            {/* المتابعات والرد */}
            <div className="mt-6 border-t border-white/[0.07] pt-5">
              <h3 className="flex items-center gap-2 text-xs font-black">
                <Reply size={15} className="text-gold-400" />
                المتابعات ({data.checkins.length})
              </h3>
              {data.checkins.length === 0 ? (
                <p className="mt-3 text-[11px] font-bold text-bone/40">لا متابعات بعد — عندما يرسل المتدرب متابعاته تظهر هنا.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {data.checkins.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-black text-bone/70">
                          {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date(c.createdAt))}
                        </span>
                        <span className="flex gap-2 text-[10px] font-black">
                          <span className="rounded-full bg-white/5 px-2.5 py-1 text-bone/60">{c.weight} كجم</span>
                          <span className={`rounded-full px-2.5 py-1 ${c.compliance >= 80 ? "bg-emerald-500/15 text-emerald-300" : c.compliance >= 50 ? "bg-yellow-500/15 text-yellow-300" : "bg-red-500/15 text-red-300"}`}>
                            التزام {c.compliance}%
                          </span>
                        </span>
                      </div>
                      {c.notes && <p className="mt-2 text-[11px] leading-6 text-bone/55">📝 {c.notes}</p>}
                      {c.questions && <p className="mt-1 text-[11px] leading-6 text-bone/55">❓ {c.questions}</p>}

                      {c.coachReply ? (
                        <div className="mt-2.5 rounded-xl border border-gold-500/30 bg-gold-500/[0.07] px-3.5 py-2.5">
                          <p className="text-[10px] font-black text-gold-300">ردك:</p>
                          <p className="mt-1 text-[11px] leading-6 text-bone/75">{c.coachReply}</p>
                        </div>
                      ) : replyFor === c.id ? (
                        <div className="mt-2.5 space-y-2">
                          <textarea autoFocus rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)}
                            className="field resize-none" placeholder="اكتب ردك للمتدرب…" />
                          <div className="flex gap-2">
                            <button onClick={() => sendReply(c.id)} disabled={saving || replyText.trim().length < 2}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gold-500 px-4 py-2.5 text-[11px] font-black text-coal-950 disabled:opacity-50">
                              {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                              إرسال الرد
                            </button>
                            <button onClick={() => { setReplyFor(null); setReplyText(""); }}
                              className="rounded-full border border-white/10 px-4 py-2.5 text-[11px] font-black text-bone/50">
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button onClick={() => { setReplyFor(c.id); setReplyText(""); }}
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 px-4 py-2 text-[10px] font-black text-gold-300 transition hover:bg-gold-500 hover:text-coal-950">
                          <Reply size={12} />
                          الرد على المتابعة
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <span className="block text-[9px] font-bold text-bone/40">{label}</span>
      <span className="block font-black text-bone">{value}</span>
    </div>
  );
}

function Card({ label, value, highlight, small }: { label: string; value: number | string; highlight?: boolean; small?: boolean }) {
  return (
    <div className={`rounded-2xl border p-3 text-center ${highlight ? "border-gold-500/50 bg-gold-500/10" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="text-[9px] font-bold text-bone/45">{label}</div>
      <div className={`mt-1 font-black ${small ? "text-sm" : "text-lg"} ${highlight ? "text-gold-300" : "text-bone"}`}>{value}</div>
    </div>
  );
}

/* ======================= المتابعات (كل المتدربين) ======================= */
function CheckinsPanel({ headers }: { headers: Record<string, string> }) {
  const [rows, setRows] = useState<{ checkin: CheckinRow; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyFor, setReplyFor] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/checkins", { headers, cache: "no-store" });
      const json = await res.json();
      if (json.ok) setRows(json.data);
    } catch { /* تجاهل */ } finally { setLoading(false); }
  }, [headers]);

  useEffect(() => { load(); }, [load]);

  async function sendReply(checkinId: number) {
    setSaving(true);
    try {
      const res = await fetch(`/api/checkins/${checkinId}`, {
        method: "PATCH", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ coachReply: replyText }),
      });
      const json = await res.json();
      if (json.ok) { setReplyFor(null); setReplyText(""); await load(); }
    } finally { setSaving(false); }
  }

  async function removeCheckin(checkinId: number) {
    if (!confirm("حذف هذه المتابعة نهائياً من قاعدة البيانات؟")) return;
    await fetch(`/api/checkins/${checkinId}`, { method: "DELETE", headers });
    setRows((prev) => prev.filter((r) => r.checkin.id !== checkinId));
  }

  if (loading) return <LoadingGrid count={3} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
          <ClipboardList size={20} />
        </span>
        <div>
          <h2 className="text-sm font-black sm:text-base">متابعات المتدربين</h2>
          <p className="mt-0.5 text-[11px] text-bone/45">
            {rows.length} متابعة — {rows.filter((r) => !r.checkin.coachReply).length} بانتظار الرد
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="grid place-items-center rounded-[2rem] border border-dashed border-white/15 px-8 py-16 text-center">
          <ClipboardList size={28} className="text-gold-400/50" />
          <p className="mt-4 max-w-md text-sm font-semibold leading-7 text-bone/50">
            لا متابعات بعد — عندما يرسل المتدربون متابعاتهم الأسبوعية من بوابتهم تظهر هنا فوراً مع إمكانية الرد.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rows.map(({ checkin, name }) => (
            <div key={checkin.id} className="rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-black">{name}</span>
                <span className="flex items-center gap-2 text-[10px] font-black text-bone/45">
                  {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(checkin.createdAt))}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] font-black">
                <span className="rounded-full bg-white/5 px-3 py-1.5 text-bone/60">{checkin.weight} كجم</span>
                <span className={`rounded-full px-3 py-1.5 ${checkin.compliance >= 80 ? "bg-emerald-500/15 text-emerald-300" : checkin.compliance >= 50 ? "bg-yellow-500/15 text-yellow-300" : "bg-red-500/15 text-red-300"}`}>
                  التزام {checkin.compliance}%
                </span>
              </div>
              {checkin.notes && <p className="mt-2.5 text-[11px] leading-6 text-bone/60">📝 {checkin.notes}</p>}
              {checkin.questions && <p className="mt-1.5 text-[11px] leading-6 text-bone/60">❓ {checkin.questions}</p>}

              <div className="mt-3 border-t border-white/[0.07] pt-3">
                {checkin.coachReply ? (
                  <div className="rounded-xl border border-gold-500/30 bg-gold-500/[0.07] px-3.5 py-2.5">
                    <p className="text-[10px] font-black text-gold-300">ردك:</p>
                    <p className="mt-1 text-[11px] leading-6 text-bone/75">{checkin.coachReply}</p>
                  </div>
                ) : replyFor === checkin.id ? (
                  <div className="space-y-2">
                    <textarea autoFocus rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)}
                      className="field resize-none" placeholder="اكتب ردك…" />
                    <div className="flex gap-2">
                      <button onClick={() => sendReply(checkin.id)} disabled={saving || replyText.trim().length < 2}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gold-500 px-4 py-2.5 text-[11px] font-black text-coal-950 disabled:opacity-50">
                        {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                        إرسال الرد
                      </button>
                      <button onClick={() => { setReplyFor(null); setReplyText(""); }}
                        className="rounded-full border border-white/10 px-4 py-2.5 text-[11px] font-black text-bone/50">إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => { setReplyFor(checkin.id); setReplyText(""); }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-gold-500/40 px-4 py-2.5 text-[11px] font-black text-gold-300 transition hover:bg-gold-500 hover:text-coal-950">
                      <Reply size={13} />
                      الرد
                    </button>
                    <button onClick={() => removeCheckin(checkin.id)}
                      className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone/40 transition hover:border-red-400/50 hover:text-red-300"
                      aria-label="حذف">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ======================= الإعدادات (نفس لوحة المدرب الحالية) ======================= */
function SettingsStub({ headers }: { headers: Record<string, string> }) {
  // إعادة استخدام مكوّن الإعدادات الحالي
  const [inner, setInner] = useState<React.ReactNode>(null);
  useEffect(() => {
    import("../coach/SettingsPanel").then((m) => {
      setInner(<m.default />);
    });
  }, []);
  return <>{inner ?? <LoadingGrid count={2} height="h-60" />}</>;
}

/* ======================= الإطار العام ======================= */
function Frame({
  headers, onLogout, onNavigate, activeLabel, children, refreshKey, onRefresh,
}: {
  headers: Record<string, string>;
  onLogout: () => void;
  onNavigate: (s: Section) => void;
  activeLabel: string;
  children: React.ReactNode;
  refreshKey: number;
  onRefresh: () => void;
}) {
  return (
    <div className="min-h-svh bg-coal-950 lg:flex lg:flex-row-reverse">
      <aside className="sticky top-0 z-40 border-b border-white/10 bg-coal-950/90 backdrop-blur-xl lg:h-svh lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-l">
        <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5 lg:py-6">
          <LogoMark size={40} />
          <div className="leading-tight">
            <div className="text-sm font-black tracking-[0.12em] text-bone">ELNANAA</div>
            <div className="mt-1 text-[9px] font-bold tracking-[0.3em] text-gold-400">COACHING</div>
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto overscroll-x-contain px-3 pb-3 lg:h-[calc(100vh-140px)] lg:flex-col lg:overflow-y-auto lg:pb-0">
          {NAV.map((item) => {
            const active = activeLabel === item.label;
            return (
              <button key={item.id} onClick={() => onNavigate(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[11px] font-black whitespace-nowrap transition-all duration-300 sm:gap-3 sm:px-4 sm:py-3 sm:text-xs lg:w-full ${
                  active ? "bg-gold-500 text-coal-950 shadow-[0_10px_25px_-10px_rgba(217,164,65,0.8)]" : "text-bone/55 hover:bg-white/5 hover:text-gold-300"
                }`}>
                <item.icon size={16} className="shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden gap-2 px-3 pb-5 lg:flex lg:flex-col">
          <button onClick={onRefresh} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-xs font-black text-bone/55 transition hover:bg-white/5 hover:text-gold-300">
            <RefreshCw size={15} /> تحديث البيانات
          </button>
          <Link href="/" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-xs font-black text-bone/55 transition hover:bg-white/5 hover:text-gold-300">
            <ArrowRight size={15} /> الموقع الرئيسي
          </Link>
          <button onClick={onLogout} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-xs font-black text-bone/55 transition hover:bg-red-500/10 hover:text-red-300">
            <LogOut size={15} /> تسجيل الخروج
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pb-24 sm:pt-8 lg:px-8 lg:pb-16 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-center justify-between gap-3 lg:hidden">
            <h1 className="text-lg font-black">{activeLabel}</h1>
            <div className="flex gap-2">
              <button onClick={onRefresh} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone/60" aria-label="تحديث">
                <RefreshCw size={15} />
              </button>
              <button onClick={onLogout} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone/60" aria-label="خروج">
                <LogOut size={15} />
              </button>
            </div>
          </div>
          <div key={refreshKey}>{children}</div>
        </div>
      </main>
    </div>
  );
}

/* شاشة الدخول — تُصَدَّر للصفحة */
export function TrainerGate({ onSuccess }: { onSuccess: (pin: string) => void }) {
  const [email, setEmail] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/coach/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, pin: value }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) { setError(json.error ?? "البريد الإلكتروني أو كلمة المرور غير صحيحة"); return; }
      onSuccess(value);
    } catch { setError("تعذّر الاتصال بالخادم"); }
    finally { setLoading(false); }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-coal-950 px-4">
      <form onSubmit={submit} className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-coal-900/80 p-8 text-center backdrop-blur-xl">
        <div className="mx-auto w-fit"><LogoMark size={56} /></div>
        <h1 className="mt-6 text-2xl font-black">لوحة التدريب</h1>
        <p className="mt-2 text-xs leading-6 text-bone/50">
          منطقة خاصة بالكابتن عبد الله النعناع — أدخل بياناتك للدخول
        </p>
        <div className="relative mt-7">
          <Mail size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-bone/35" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          className="field pr-10 text-left" placeholder="البريد الإلكتروني" dir="ltr" autoComplete="email" autoFocus />
        </div>
        <input type="password" value={value} onChange={(e) => setValue(e.target.value)}
          className="field mt-3 text-center text-lg tracking-[0.2em]" placeholder="كلمة المرور" dir="ltr" required autoComplete="current-password" />
        {error && (
          <div className="mt-3 rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-200">{error}</div>
        )}
        <button type="submit" disabled={loading || email.length === 0 || value.length === 0}
          className="btn-shine mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 transition-transform hover:scale-[1.02] disabled:opacity-50">
          {loading ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
          {loading ? "جارٍ التحقق…" : "دخول اللوحة"}
        </button>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-bone/50 transition hover:text-gold-300">
          <ArrowLeft size={14} /> العودة للموقع
        </Link>
      </form>
    </div>
  );
}
