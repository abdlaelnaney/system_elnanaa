"use client";

import type { ExerciseRow } from "@/db/schema";
import { MUSCLE_GROUPS } from "@/lib/plans";
import { Dumbbell, Loader2, Pencil, Plus, Search, Trash2, Video, X } from "lucide-react";
import { getEmbedUrl, parseVideoUrl } from "@/lib/video";
import { useEffect, useMemo, useState } from "react";
import { useUiLanguage } from "@/lib/ui-language";
import { CoachBadge, EmptyState, LoadingGrid, Modal } from "./ui";

const MUSCLE_COLORS: Record<string, string> = {
  صدر: "border-sky-400/30 bg-sky-500/10 text-sky-200",
  ظهر: "border-violet-400/30 bg-violet-500/10 text-violet-200",
  أرجل: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  كتف: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  باي: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  تراي: "border-cyan-400/30 bg-cyan-500/10 text-cyan-200",
  بطن: "border-orange-400/30 bg-orange-500/10 text-orange-200",
  كارديو: "border-lime-400/30 bg-lime-500/10 text-lime-200",
  "Warm-up": "border-orange-400/30 bg-orange-500/10 text-orange-200",
  "Rotator Cuff & Shoulder Stabilizers": "border-orange-400/30 bg-orange-500/10 text-orange-200",
  "Lower Body / Leg Warm-up": "border-amber-400/30 bg-amber-500/10 text-amber-200",
  "Mobility & Flexibility": "border-teal-400/30 bg-teal-500/10 text-teal-200",
  "Disc Injury / Back-Friendly": "border-blue-400/30 bg-blue-500/10 text-blue-200",
  "Home Workouts": "border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200",
  "Posture / Rounded Shoulders & Scapular Winging": "border-violet-400/30 bg-violet-500/10 text-violet-200",
};

const EXERCISE_SECTIONS = [
  { id: "chest", ar: "الصدر", en: "Chest", groups: ["صدر"] },
  { id: "back", ar: "الظهر", en: "Back", groups: ["ظهر"] },
  { id: "shoulders", ar: "الأكتاف", en: "Shoulders", groups: ["كتف"] },
  { id: "arms", ar: "الذراعان (باي / تراي)", en: "Arms (Biceps / Triceps)", groups: ["باي", "تراي"] },
  { id: "legs", ar: "الأرجل", en: "Legs", groups: ["أرجل"], names: ["Bulgarian Split Squat", "Glute Bridge"] as readonly string[] },
  { id: "core", ar: "الجذع / البطن", en: "Core / Abs", groups: ["بطن"] },
  { id: "cardio", ar: "الكارديو", en: "Cardio", groups: ["كارديو"] },
  { id: "home", ar: "تمارين منزلية", en: "Home Workouts", groups: ["Home Workouts"] },
  { id: "warmup", ar: "التسخين (الكتف والرجل)", en: "Warm-up (Shoulder & Legs)", groups: ["Warm-up", "Rotator Cuff & Shoulder Stabilizers", "Lower Body / Leg Warm-up"] },
  { id: "rotator-cuff", ar: "مثبتات الكتف", en: "Rotator Cuff & Shoulder Stabilizers", groups: ["Rotator Cuff & Shoulder Stabilizers"] },
  { id: "lower-warmup", ar: "تسخين الرجل والمفاصل", en: "Lower Body / Leg Warm-up", groups: ["Lower Body / Leg Warm-up"] },
  { id: "mobility", ar: "المرونة والإطالة", en: "Mobility & Flexibility", groups: ["Mobility & Flexibility"] },
  { id: "back-friendly", ar: "ملائمة للظهر والغضروف", en: "Disc Injury / Back-Friendly", groups: ["Disc Injury / Back-Friendly"] },
  { id: "posture", ar: "تقويم الأكتاف ولوح الكتف", en: "Posture / Rounded Shoulders & Scapular Winging", groups: ["Posture / Rounded Shoulders & Scapular Winging"] },
] as const;

function isInSection(exercise: ExerciseRow, sectionId: string) {
  const section = EXERCISE_SECTIONS.find((item) => item.id === sectionId);
  return Boolean(section && (
    (section.groups as readonly string[]).includes(exercise.muscleGroup) ||
    ("names" in section && section.names.includes(exercise.name))
  ));
}

function muscleGroupLabel(group: string, isEnglish: boolean) {
  if (!isEnglish) return group === "Home Workouts" ? "تمارين منزلية" : group;
  const labels: Record<string, string> = {
    صدر: "Chest",
    ظهر: "Back",
    أرجل: "Legs",
    كتف: "Shoulders",
    باي: "Biceps",
    تراي: "Triceps",
    بطن: "Core / Abs",
    كارديو: "Cardio",
    "Home Workouts": "Home Workouts",
    "Rotator Cuff & Shoulder Stabilizers": "Rotator Cuff & Shoulder Stabilizers",
    "Lower Body / Leg Warm-up": "Lower Body / Leg Warm-up",
    "Posture / Rounded Shoulders & Scapular Winging": "Posture / Rounded Shoulders & Scapular Winging",
  };
  const arabicLabels: Record<string, string> = {
    "Rotator Cuff & Shoulder Stabilizers": "مثبتات الكتف",
    "Lower Body / Leg Warm-up": "تسخين الرجل والمفاصل",
    "Posture / Rounded Shoulders & Scapular Winging": "تقويم الأكتاف ولوح الكتف",
    "Mobility & Flexibility": "المرونة والإطالة",
    "Disc Injury / Back-Friendly": "ملائمة للظهر والغضروف",
    "Warm-up": "تسخين",
  };
  return isEnglish ? (labels[group] ?? group) : (arabicLabels[group] ?? group);
}

export default function ExercisesLibrary({ headers }: { headers: Record<string, string> }) {
  const isEnglish = useUiLanguage() === "en";
  const [exercises, setExercises] = useState<ExerciseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", muscleGroup: "صدر", videoUrl: "" });
  const [editingVideo, setEditingVideo] = useState<ExerciseRow | null>(null);
  const [playingVideo, setPlayingVideo] = useState<ExerciseRow | null>(null);
  const [videoValue, setVideoValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/exercises", { headers, cache: "no-store" });
      const json = await res.json();
      if (json.ok) setExercises(json.data ?? []);
    } catch {
      /* تجاهل */
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    return exercises.filter((e) => {
      if (group !== "all" && !isInSection(e, group)) return false;
      if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [exercises, query, group]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/exercises", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? "تعذّر الحفظ");
        return;
      }
      setModalOpen(false);
      setForm({ name: "", muscleGroup: form.muscleGroup, videoUrl: "" });
      await load();
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setBusy(false);
    }
  }

  async function remove(exercise: ExerciseRow) {
    if (!confirm(`حذف "${exercise.name}" من المكتبة نهائياً؟`)) return;
    setExercises((prev) => prev.filter((e) => e.id !== exercise.id));
    await fetch(`/api/exercises/${exercise.id}`, { method: "DELETE", headers });
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-white/10 bg-coal-900/70 p-4 sm:gap-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
            <Dumbbell size={20} />
          </span>
          <div>
            <h2 className="text-sm font-black sm:text-base">مكتبة التمارين</h2>
            <p className="mt-0.5 text-[11px] text-bone/45">
              {exercises.length} {isEnglish ? "exercises across" : "تمريناً ضمن"} {EXERCISE_SECTIONS.length} {isEnglish ? "sections" : "أقسام"}
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            setError("");
            setModalOpen(true);
          }}
          className="btn-shine inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-6 py-3 text-xs font-black text-coal-950 transition-transform duration-300 hover:scale-[1.03]"
        >
          <Plus size={15} />
          إضافة تمرين
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full min-w-0 flex-1 sm:min-w-56">
          <Search size={15} className="absolute right-4 top-1/2 -translate-y-1/2 text-bone/35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="field pr-11"
            placeholder="ابحث في المكتبة…"
          />
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {[{ id: "all", ar: "الكل", en: "All Exercises" }, ...EXERCISE_SECTIONS].map((section) => {
            const count = section.id === "all"
              ? exercises.length
              : exercises.filter((exercise) => isInSection(exercise, section.id)).length;
            const selected = group === section.id;
            return (
            <button
              key={section.id}
              onClick={() => setGroup(section.id)}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start text-[10px] font-black transition sm:text-[11px] ${
                selected
                  ? "bg-gold-500 text-coal-950"
                  : "border-white/10 bg-white/[0.02] text-bone/60 hover:border-gold-500/40 hover:text-gold-300"
              }`}
            >
              <span>{isEnglish ? section.en : section.ar}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] ${selected ? "bg-coal-950/15" : "bg-white/[0.06]"}`}>
                {count}
              </span>
            </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingGrid count={6} height="h-28" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Dumbbell} text="لا توجد تمارين مطابقة — جرّب كلمة أخرى أو أضف تمريناً جديداً." />
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {filtered.map((exercise) => (
            <div
              key={exercise.id}
              className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-coal-900/60 px-3 py-3 transition hover:border-gold-500/30 sm:px-4 sm:py-3.5"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
                <Dumbbell size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-extrabold">{exercise.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[9px] font-black ${
                      MUSCLE_COLORS[exercise.muscleGroup] ??
                      "border-white/20 bg-white/5 text-bone/60"
                    }`}
                  >
                    {muscleGroupLabel(exercise.muscleGroup, isEnglish)}
                  </span>
                  {exercise.isCustom && <CoachBadge tone="green">مخصص</CoachBadge>}
                </span>
              </span>
              <button
                onClick={() => setPlayingVideo(exercise)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-bone/40 transition hover:border-gold-500/50 hover:text-gold-300"
                aria-label="تشغيل فيديو التمرين"
              >
                <Video size={13} />
              </button>
              <button
                onClick={() => {
                  setEditingVideo(exercise);
                  setVideoValue(exercise.videoUrl ?? "");
                }}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-bone/40 transition hover:border-gold-500/50 hover:text-gold-300"
                aria-label="تعديل فيديو التمرين"
              >
                <Video size={13} />
              </button>
              <button
                onClick={() => remove(exercise)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-bone/40 opacity-0 transition group-hover:opacity-100 hover:border-red-400/50 hover:text-red-300"
                aria-label="حذف"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="إضافة تمرين جديد"
        subtitle="أضف تمريناً مخصصاً لمكتبتك"
      >
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">اسم التمرين *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="field"
              placeholder="مثال: بنش برس بالبار"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">
              مجموعة العضلات *
            </label>
            <div className="flex flex-wrap gap-2">
              {MUSCLE_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setForm({ ...form, muscleGroup: g })}
                  className={`rounded-full px-3.5 py-2 text-[11px] font-black transition ${
                    form.muscleGroup === g
                      ? "bg-gold-500 text-coal-950"
                      : "border border-white/10 text-bone/55"
                  }`}
                >
                  {muscleGroupLabel(g, isEnglish)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">رابط فيديو التمرين (YouTube / Shorts أو رابط مباشر MP4)</label>
            <input
              type="url"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              className="field"
              placeholder="/videos/exercise.mp4"
              dir="ltr"
            />
            {form.videoUrl && (() => {
              const source = parseVideoUrl(form.videoUrl);
              return source.type === "youtube" ? (
                <iframe src={getEmbedUrl(source.videoId)} title="معاينة فيديو التمرين" allow="autoplay; fullscreen" allowFullScreen className="mt-3 aspect-video w-full rounded-xl border border-white/10 bg-black" />
              ) : source.type === "direct" ? (
                <video src={source.url} controls playsInline preload="metadata" className="mt-3 aspect-video w-full rounded-xl bg-black object-contain" />
              ) : (
                <p className="mt-3 text-[10px] font-bold text-amber-200">رابط الفيديو غير مدعوم؛ استخدم YouTube أو MP4/WebM.</p>
              );
            })()}
          </div>
          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-200">
              {error}
            </div>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 text-bone/50 transition hover:text-bone"
              aria-label="إلغاء"
            >
              <X size={16} />
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3 text-sm font-black text-coal-950 disabled:opacity-60"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              إضافة للمكتبة
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        open={Boolean(playingVideo)}
        onClose={() => setPlayingVideo(null)}
        title={playingVideo?.name ?? "فيديو التمرين"}
        subtitle="تشغيل داخل النظام — YouTube مضمّن أو ملف مباشر"
        wide
      >
        {playingVideo?.videoUrl ? (
          (() => {
            const source = parseVideoUrl(playingVideo.videoUrl);
            return source.type === "youtube" ? (
              <iframe
                src={getEmbedUrl(source.videoId)}
                title={playingVideo.name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="aspect-video w-full rounded-2xl border border-white/10 bg-black"
              />
            ) : source.type === "direct" ? (
              <video src={source.url} controls playsInline autoPlay className="aspect-video w-full rounded-2xl bg-black object-contain" />
            ) : (
              <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-white/15 px-6 text-center text-sm font-bold text-bone/50">
                رابط الفيديو غير مدعوم. استخدم YouTube أو رابط MP4/WebM أو مساراً داخلياً.
              </div>
            );
          })()
        ) : (
          <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 text-center text-sm font-bold leading-7 text-bone/50">
            لم يُعيّن فيديو لهذا التمرين بعد.
            <br />
            استخدم زر تعديل الفيديو لإضافة مسار داخلي.
          </div>
        )}
      </Modal>
      <Modal
        open={Boolean(editingVideo)}
        onClose={() => setEditingVideo(null)}
        title="تعديل فيديو التمرين"
        subtitle={editingVideo?.name ?? ""}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold text-bone/60">رابط فيديو التمرين (YouTube / Shorts أو رابط مباشر MP4)</label>
            <input
              type="text"
              value={videoValue}
              onChange={(e) => setVideoValue(e.target.value)}
              className="field"
              placeholder="/videos/barbell-squat.mp4"
              dir="ltr"
            />
            <p className="mt-1.5 text-[10px] leading-5 text-bone/40">يُشغّل الفيديو داخل مشغل النظام ولا يستخدم YouTube.</p>
            {videoValue && (() => {
              const source = parseVideoUrl(videoValue);
              return source.type === "youtube" ? (
                <iframe src={getEmbedUrl(source.videoId)} title="معاينة فيديو التمرين" allow="autoplay; fullscreen" allowFullScreen className="mt-3 aspect-video w-full rounded-xl border border-white/10 bg-black" />
              ) : source.type === "direct" ? (
                <video src={source.url} controls playsInline preload="metadata" className="mt-3 aspect-video w-full rounded-xl bg-black object-contain" />
              ) : (
                <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/[0.07] px-3 py-2 text-[10px] font-bold text-amber-200">الرابط غير مدعوم حتى تكتمل صيغة YouTube أو MP4/WebM أو المسار الداخلي.</p>
              );
            })()}
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!editingVideo) return;
              setBusy(true);
              try {
                await fetch(`/api/exercises/${editingVideo.id}`, {
                  method: "PATCH",
                  headers: { ...headers, "Content-Type": "application/json" },
                  body: JSON.stringify({ videoUrl: videoValue }),
                });
                setEditingVideo(null);
                await load();
              } finally {
                setBusy(false);
              }
            }}
            disabled={busy}
            className="btn-shine flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3 text-sm font-black text-coal-950"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Video size={15} />}
            حفظ الفيديو
          </button>
        </div>
      </Modal>
    </div>
  );
}
