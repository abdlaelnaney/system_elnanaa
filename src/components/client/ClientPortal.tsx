"use client";

import type {
  CheckinRow,
  DailyMealStateRow,
  DietPlanRow,
  FoodRow,
  IntakeRow,
  MealLogRow,
  RecipeRow,
  WorkoutPlanRow,
  WorkoutProgressRow,
} from "@/db/schema";
import { INTAKE_GOAL_LABELS, type IntakeGoal } from "@/lib/calories";
import { BODY_MEASUREMENT_FIELDS, type BodyMeasurementField } from "@/lib/body-measurements";
import {
  getWaterTargetCups,
  WATER_CUP_ML,
  WATER_REMINDER_INTERVALS,
  type WaterReminderInterval,
  WATER_REMINDER_TEXTS,
} from "@/lib/water";
import { itemsTotals, mealOptions, type DietItem, type Meal } from "@/lib/plans";
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  CalendarCheck,
  Check,
  ChevronDown,
  Droplets,
  Flame,
  Loader2,
  Lock,
  LogIn,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Salad,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
  Timer,
  UtensilsCrossed,
  Dumbbell,
  Video,
  Volume2,
  X,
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
  dailyMealStates: DailyMealStateRow[];
  waterCups: number;
  waterGoalLiters: number;
  todayTotals: { calories: number; protein: number; carbs: number; fats: number };
}

const STATUS_LABELS: Record<string, { label: string; classes: string }> = {
  new: { label: "جديد — قيد الإعداد", classes: "border-sky-400/40 bg-sky-500/10 text-sky-200" },
  reviewing: { label: "قيد المراجعة", classes: "border-yellow-400/40 bg-yellow-500/10 text-yellow-200" },
  active: { label: "اشتراك نشط", classes: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" },
  paused: { label: "متوقف مؤقتاً", classes: "border-white/20 bg-white/5 text-bone/60" },
};

const BODY_MEASUREMENT_LABELS: Record<BodyMeasurementField, { ar: string; en: string }> = {
  waistCm: { ar: "الخصر", en: "Waist" },
  abdomenCm: { ar: "البطن", en: "Abdomen" },
  hipsCm: { ar: "الورك", en: "Hips" },
  chestCm: { ar: "الصدر", en: "Chest" },
  armCm: { ar: "الذراع", en: "Arm" },
  thighCm: { ar: "الفخذ", en: "Thigh" },
};

function playAlertTone(type: "water" | "rest") {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === "water") {
      // Pleasant water reminder chime
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.3); // G5
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else {
      // Workout rest completion beep
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(739.99, now + 0.14); // F#5
      osc.frequency.setValueAtTime(880, now + 0.28); // A5
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch {
    // AudioContext blocked or unsupported in environment
  }
}

function triggerVibration(pattern: number | number[] = [250, 100, 250, 100, 400]) {
  try {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Vibration blocked or unsupported
  }
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  const secs = Math.max(0, totalSeconds) % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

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
  const [bodyMeasurements, setBodyMeasurements] = useState<Record<BodyMeasurementField, string>>({
    waistCm: "",
    abdomenCm: "",
    hipsCm: "",
    chestCm: "",
    armCm: "",
    thighCm: "",
  });
  const [sending, setSending] = useState(false);
  const [checkinMsg, setCheckinMsg] = useState("");
  const [checkinErr, setCheckinErr] = useState("");
  const [previewImage, setPreviewImage] = useState<string | null>(null); 
  type TransformationPhoto = {
  id: string;
  image: string;
  createdAt: string;
  note?: string;
};

type SleepEntry = {
  id: string;
  date: string;
  hours: number;
  quality: "poor" | "fair" | "good" | "great";
};

const TRANSFORMATION_STORAGE_KEY = "elnanaa_transformation_journey_v1";
const SLEEP_STORAGE_KEY = "elnanaa_sleep_cycle_v1";

const [transformationGallery, setTransformationGallery] = useState<TransformationPhoto[]>([]);
const [sleepLogs, setSleepLogs] = useState<SleepEntry[]>([]);
const [sleepHoursInput, setSleepHoursInput] = useState<string>("7.5");
const [sleepQualityInput, setSleepQualityInput] = useState<SleepEntry["quality"]>("good");
  const [imagePendingReview, setImagePendingReview] = useState(false);
  const [selectedWeek1, setSelectedWeek1] = useState<number | null>(null);
  const [selectedWeek2, setSelectedWeek2] = useState<number | null>(null);

  // السجل اليومي
  const [foodPicker, setFoodPicker] = useState(false);
  const [recipePicker, setRecipePicker] = useState(false);
  const [logBusy, setLogBusy] = useState(false);
  const [logMsg, setLogMsg] = useState<{ tone: "gold" | "green"; text: string } | null>(null);
  const [todayChoiceOpen, setTodayChoiceOpen] = useState(false);
  const [mealType, setMealType] = useState<"فطار"|"غداء"|"عشاء"|"سناك">("فطار");
  const [mealEditTarget, setMealEditTarget] = useState<{
    mealKey: string;
    mealName: string;
    items: DietItem[];
    completed: boolean;
    mode: "add" | "replace";
  } | null>(null);
  const [dailyPlanBusy, setDailyPlanBusy] = useState(false);
  const [dailyPlanMessage, setDailyPlanMessage] = useState("");
  const [waterBusy, setWaterBusy] = useState(false);
  const [waterError, setWaterError] = useState("");
  const [playingExercise, setPlayingExercise] = useState<{ name: string; videoUrl: string | null } | null>(null);

  // تنبيهات شرب المياه الدورية
  const [waterReminderInterval, setWaterReminderInterval] = useState<0 | 60 | 90>(0);
  const [waterReminderSecondsLeft, setWaterReminderSecondsLeft] = useState(0);
  const [waterAlertOpen, setWaterAlertOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");
  const [reminderEmail, setReminderEmail] = useState("");
  const [reminderSaving, setReminderSaving] = useState(false);
  useEffect(() => {
  try {
    const savedGallery = localStorage.getItem(TRANSFORMATION_STORAGE_KEY);
    if (savedGallery) {
      setTransformationGallery(JSON.parse(savedGallery));
    }
    const savedSleep = localStorage.getItem(SLEEP_STORAGE_KEY);
    if (savedSleep) {
      setSleepLogs(JSON.parse(savedSleep));
    }
  } catch (err) {
    console.error("Failed to load localStorage trackers:", err);
  }
}, []);

const saveTransformationPhoto = (imageData: string, note?: string) => {
  const newItem: TransformationPhoto = {
    id: crypto.randomUUID(),
    image: imageData,
    createdAt: new Date().toISOString(),
    note,
  };
  setTransformationGallery((prev) => {
    const updated = [newItem, ...prev];
    try {
      localStorage.setItem(TRANSFORMATION_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save transformation gallery:", err);
    }
    return updated;
  });
};

const deleteTransformationPhoto = (id: string) => {
  setTransformationGallery((prev) => {
    const updated = prev.filter((item) => item.id !== id);
    try {
      localStorage.setItem(TRANSFORMATION_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to update transformation gallery:", err);
    }
    return updated;
  });
};

const addSleepEntry = () => {
  const hours = Number(sleepHoursInput);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) return;

  const entry: SleepEntry = {
    id: crypto.randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    hours,
    quality: sleepQualityInput,
  };

  setSleepLogs((prev) => {
    const updated = [entry, ...prev];
    try {
      localStorage.setItem(SLEEP_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save sleep logs:", err);
    }
    return updated;
  });
};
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
      setWaterReminderInterval(
  json.data.waterReminderInterval === 60 || json.data.waterReminderInterval === 90
    ? json.data.waterReminderInterval
    : 0
);
const registeredEmail =
  typeof json.data.intake?.email === "string"
    ? json.data.intake.email.trim()
    : typeof json.data.client?.email === "string"
      ? json.data.client.email.trim()
      : "";
const savedReminderEmail =
  typeof json.data.waterReminderEmail === "string"
    ? json.data.waterReminderEmail.trim()
    : "";
setReminderEmail(savedReminderEmail || registeredEmail);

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

  // التحقق من دعم وصلاحية إشعارات المتصفح
  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("Notification" in window) {
        setNotificationPermission(Notification.permission);
      } else {
        setNotificationPermission("unsupported");
      }
    }
  }, []);

  // استرجاع خيار التنبيه الدوري المحفوظ للمتدرب
  useEffect(() => {
    if (!data?.intake?.id) return;
    try {
      const saved = localStorage.getItem(`elnanaa_water_reminder_${data.intake.id}`);
      if (saved === "60" || saved === "90") {
        const interval = Number(saved) as 60 | 90;
        setWaterReminderInterval(interval);
        setWaterReminderSecondsLeft(interval * 60);
      }
    } catch {
      // Ignore
    }
  }, [data?.intake?.id]);

  // إطلاق تنبيه شرب المياه (إشعار متصفح + صوت واهتزاز + تنبيه بديل داخل الصفحة)
  const triggerWaterAlert = useCallback(() => {
    playAlertTone("water");
    triggerVibration([250, 120, 250, 120, 350]);

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(
          isEnglish ? WATER_REMINDER_TEXTS.en.title : WATER_REMINDER_TEXTS.ar.title,
          {
            body: isEnglish ? WATER_REMINDER_TEXTS.en.body : WATER_REMINDER_TEXTS.ar.body,
            icon: "/favicon.ico",
          }
        );
      } catch {
        // Fallback to in-page alert
      }
    }

    setWaterAlertOpen(true);
  }, [isEnglish]);

  // تغيير فترة التنبيه (0 = متوقف / 60 دقيقة / 90 دقيقة)
  const changeWaterReminderInterval = useCallback(async (interval: 0 | 60 | 90) => {
    setWaterReminderInterval(interval);
    if (data?.intake?.id) {
      try {
        if (interval === 0) {
          localStorage.removeItem(`elnanaa_water_reminder_${data.intake.id}`);
        } else {
          localStorage.setItem(`elnanaa_water_reminder_${data.intake.id}`, String(interval));
        }
      } catch {
        // Ignore
      }
    }

    if (interval > 0) {
      setWaterReminderSecondsLeft(interval * 60);
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
        try {
          const perm = await Notification.requestPermission();
          setNotificationPermission(perm);
        } catch {
          // Ignore
        }
      }
    } else {
      setWaterReminderSecondsLeft(0);
    }
  }, [data?.intake?.id]);

  // العد التنازلي لتنبيه شرب المياه الدوري
  useEffect(() => {
    if (waterReminderInterval <= 0) {
  setWaterReminderSecondsLeft(0);
  return;
}
    

    const intervalTimer = window.setInterval(() => {
      setWaterReminderSecondsLeft((prev) => {
        if (prev <= 1) {
          triggerWaterAlert();
          return waterReminderInterval * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalTimer);
  }, [waterReminderInterval, triggerWaterAlert]);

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

  async function persistDailyMeal(
    mealKey: string,
    mealName: string,
    items: DietItem[],
    completed: boolean,
    removed = false,
  ) {
    if (!data?.dietPlan) return;
    setDailyPlanBusy(true);
    setDailyPlanMessage("");
    try {
      const response = await fetch("/api/daily-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "meal",
          intakeId: data.intake.id,
          phone,
          dietPlanId: data.dietPlan.id,
          mealKey,
          mealName,
          items,
          completed,
          removed,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? (isEnglish ? "Could not update this meal." : "تعذّر تحديث الوجبة."));
      }
      const saved = json.data as DailyMealStateRow;
      setData((current) =>
        current
          ? {
              ...current,
              dailyMealStates: [
                saved,
                ...current.dailyMealStates.filter((item) => item.mealKey !== mealKey),
              ],
            }
          : current,
      );
      setDailyPlanMessage(isEnglish ? "Today's meal plan was updated." : "تم تحديث وجبة اليوم.");
    } catch (saveError) {
      setDailyPlanMessage(
        saveError instanceof Error
          ? saveError.message
          : isEnglish ? "Could not update this meal." : "تعذّر تحديث الوجبة.",
      );
    } finally {
      setDailyPlanBusy(false);
    }
  }

  async function restoreCoachPlan() {
    if (!data?.dietPlan || dailyPlanBusy) return;
    const confirmed = window.confirm(isEnglish
      ? "Restore the coach's plan for today? This clears today's meal edits and checklist."
      : "استعادة خطة الكابتن لليوم؟ سيؤدي ذلك إلى مسح تعديلات وقائمة اليوم فقط.");
    if (!confirmed) return;

    setDailyPlanBusy(true);
    setDailyPlanMessage("");
    try {
      const response = await fetch("/api/daily-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore",
          intakeId: data.intake.id,
          phone,
          dietPlanId: data.dietPlan.id,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? (isEnglish ? "Could not restore the coach's plan." : "تعذّرت استعادة خطة الكابتن."));
      }
      setData((current) => current
        ? {
            ...current,
            dailyMealStates: current.dailyMealStates.filter((state) => state.dietPlanId !== data.dietPlan?.id),
          }
        : current);
      setDailyPlanMessage(isEnglish ? "The coach's plan was restored for today." : "تمت استعادة خطة الكابتن لليوم.");
    } catch (restoreError) {
      setDailyPlanMessage(restoreError instanceof Error
        ? restoreError.message
        : isEnglish ? "Could not restore the coach's plan." : "تعذّرت استعادة خطة الكابتن.");
    } finally {
      setDailyPlanBusy(false);
    }
  }

  async function updateWaterCups(cups: number) {
    if (!data || waterBusy) return;
    setWaterBusy(true);
    setWaterError("");
    try {
      const maxAllowed = Math.max(waterTargetCups, data.waterCups);
      const safeCups = Number.isFinite(cups) ? Math.trunc(cups) : NaN;
      const clampedCups = Number.isFinite(safeCups)
        ? Math.max(0, Math.min(safeCups, maxAllowed))
        : NaN;
      if (!Number.isInteger(clampedCups)) {
        setWaterError("بيانات الكوب غير صحيحة");
        setWaterBusy(false);
        return;
      }
      const response = await fetch("/api/daily-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "water", intakeId: data.intake.id, phone: data.intake.phone, cups: clampedCups }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? (isEnglish ? "Could not update water." : "تعذّر تحديث شرب المياه."));
      }
      setData((current) => current ? { ...current, waterCups: json.data.cups } : current);
    } catch (saveError) {
      setWaterError(saveError instanceof Error ? saveError.message : "تعذّر تحديث شرب المياه.");
    } finally {
      setWaterBusy(false);
    }
  }

  async function saveWaterReminderSettings(nextInterval: 0 | 60 | 90, nextEmail: string) {
    if (!data?.intake?.id || !data?.intake?.phone) return;
    setReminderSaving(true);
    try {
      const res = await fetch("/api/daily-tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "water-reminder",
          intakeId: data.intake.id,
          phone: data.intake.phone,
          interval: nextInterval,
          email: nextEmail.trim() || null,
        }),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        setWaterReminderInterval(nextInterval);
      }
    } finally {
      setReminderSaving(false);
    }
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
        body: JSON.stringify({
          intakeId: data.intake.id,
          weight: Number(weight),
          compliance: Number(compliance),
          notes,
          questions,
          ...Object.fromEntries(BODY_MEASUREMENT_FIELDS.map((field) => [
            field,
            bodyMeasurements[field] === "" ? null : Number(bodyMeasurements[field]),
          ])),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setCheckinErr(json.error ?? "تعذّر إرسال المتابعة");
        return;
      }
      setCheckinMsg(json.message);
      setNotes("");
      setQuestions("");
      setBodyMeasurements({
        waistCm: "",
        abdomenCm: "",
        hipsCm: "",
        chestCm: "",
        armCm: "",
        thighCm: "",
      });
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
  const dailyMeals = meals.map((meal, index) => {
    const mealKey = meal.id || `meal-${index}`;
    const saved = data.dailyMealStates.find((item) => item.mealKey === mealKey);
    const options = mealOptions(meal);
    return {
      meal,
      mealKey,
      sourceIndex: index,
      options,
      items: saved?.items ?? options[0]?.items ?? meal.items ?? [],
      completed: saved?.completed ?? false,
      removed: saved?.removed ?? false,
    };
  }).filter((dailyMeal) => !dailyMeal.removed);
  const totalMacros = dailyMeals.reduce(
    (total, dailyMeal) => {
      const current = itemsTotals(dailyMeal.items);
      return {
        calories: total.calories + current.calories,
        protein: total.protein + current.protein,
        carbs: total.carbs + current.carbs,
        fats: total.fats + current.fats,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
  const totals = dailyMeals.length
    ? {
        calories: Math.round(totalMacros.calories),
        protein: Math.round(totalMacros.protein),
        carbs: Math.round(totalMacros.carbs),
        fats: Math.round(totalMacros.fats),
      }
    : null;
  const goalLabel = INTAKE_GOAL_LABELS[intake.goal as IntakeGoal]?.split(" — ")[0] ?? intake.goal;
  const waterGoalLiters = data.waterGoalLiters ?? intake.waterGoalLiters ?? 2.5;
  const waterTargetCups = getWaterTargetCups(waterGoalLiters);

  const target = {
    calories: Math.round(data.dietPlan?.targetCalories ?? intake.targetCalories),
    protein: Math.round(data.dietPlan?.targetProtein ?? intake.targetProtein),
    carbs: Math.round(data.dietPlan?.targetCarbs ?? intake.targetCarbs),
    fats: Math.round(data.dietPlan?.targetFats ?? intake.targetFats),
  };
  const consumedFromPlan = dailyMeals.reduce((total, dailyMeal) => {
    if (!dailyMeal.completed) return total;
    const meal = itemsTotals(dailyMeal.items);
    return {
      calories: total.calories + meal.calories,
      protein: total.protein + meal.protein,
      carbs: total.carbs + meal.carbs,
      fats: total.fats + meal.fats,
    };
  }, { calories: 0, protein: 0, carbs: 0, fats: 0 });
  const consumed = {
    calories: data.todayTotals.calories + consumedFromPlan.calories,
    protein: data.todayTotals.protein + consumedFromPlan.protein,
    carbs: data.todayTotals.carbs + consumedFromPlan.carbs,
    fats: data.todayTotals.fats + consumedFromPlan.fats,
  };
  const remaining = {
    calories: Math.max(0, target.calories - consumed.calories),
    protein: Math.max(0, target.protein - consumed.protein),
    carbs: Math.max(0, target.carbs - consumed.carbs),
    fats: Math.max(0, target.fats - consumed.fats),
  };

  function openMealEditor(
    mealKey: string,
    mealName: string,
    items: DietItem[],
    completed: boolean,
    mode: "add" | "replace",
  ) {
    setMealEditTarget({ mealKey, mealName, items, completed, mode });
    setTodayChoiceOpen(true);
  }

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
        {!intake.targetsConfirmed && target.calories > 0 && (
          <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/[0.05] px-3.5 py-2.5 text-[10px] font-bold leading-5 text-amber-100/80">
            {isEnglish
              ? "These calorie and macro values are an initial estimate and may be revised by your coach."
              : "السعرات والماكروز المعروضة تقدير أولي قابل للمراجعة والتعديل من الكابتن قبل اعتماد الخطة."}
          </p>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl border border-gold-500/20 bg-coal-900/70 p-3 xl:grid-cols-[0.95fr_1.25fr] xl:items-center">
          {/* السعرات بارزة على اليمين */}
          <div className="flex flex-col justify-center">
            <Progress isEnglish={isEnglish} label={isEnglish ? "Calories" : "السعرات"} unit={isEnglish ? "kcal" : "سعر"} value={consumed.calories} target={target.calories} remaining={remaining.calories} big />
          </div>
          {/* البروتين والكارب والدهون مدمجين جنبها */}
          <div className="grid grid-cols-3 gap-2">
            <Progress isEnglish={isEnglish} label={isEnglish ? "Protein" : "البروتين"} unit={isEnglish ? "g" : "جم"} value={consumed.protein} target={target.protein} remaining={remaining.protein} />
            <Progress isEnglish={isEnglish} label={isEnglish ? "Carbs" : "الكربوهيدرات"} unit={isEnglish ? "g" : "جم"} value={consumed.carbs} target={target.carbs} remaining={remaining.carbs} />
            <Progress isEnglish={isEnglish} label={isEnglish ? "Fat" : "الدهون"} unit={isEnglish ? "g" : "جم"} value={consumed.fats} target={target.fats} remaining={remaining.fats} />
          </div>
        </div>

        {/* وتحتهم زر هتاكل إيه النهاردة؟ */}
        {data.unlocked ? (
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => { setMealEditTarget(null); setTodayChoiceOpen(true); }} disabled={logBusy}
             className="inline-flex items-center gap-2 rounded-xl border border-gold-500/30 bg-gold-500/15 px-3.5 py-2 text-xs font-bold text-gold-200 transition hover:bg-gold-500/25">
              <Salad size={15} /> 
              {isEnglish ? "+ Extra meal" : "+ وجبة خارج النظام"}
            </button>
          </div>
        ) : (
          <div className="mt-5">
            <LockedBanner reason={data.unlockReason} />
          </div>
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
            {isEnglish ? `Additional meal log (${data.todayLogs.length})` : `سجل الوجبات الإضافية اليوم (${data.todayLogs.length})`}
          </h3>
          {data.todayLogs.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-2.5 text-center text-[11px] font-bold text-bone/35">
              {data.unlocked
                ? (isEnglish
                  ? "No extra meals logged. Coach-plan meals are tracked above when checked as eaten."
                  : "لا توجد وجبات إضافية اليوم.")
                : (isEnglish ? "Your meal log will appear here after activation." : "سيظهر سجل وجباتك هنا بعد تفعيل الاشتراك.")}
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
      <div className="grid grid-cols-1 gap-5 ">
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
          )}
        </section>
          <section className="rounded-[1.75rem] border border-sky-400/20 bg-gradient-to-br from-sky-500/[0.08] to-coal-900/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-400/10 text-sky-300">
              <Droplets size={20} />
            </span>
            <div>
              <h2 className="text-sm font-black sm:text-base">{isEnglish ? "Daily water tracker" : "متتبع شرب المياه اليومي"}</h2>
              <p className="mt-1 text-[10px] font-bold text-bone/45">
                {isEnglish ? `Daily goal: ${waterGoalLiters.toFixed(1)} L · ${WATER_CUP_ML} ml per cup` : `هدفك اليومي: ${waterGoalLiters.toFixed(1)} لتر · الكوب ${WATER_CUP_ML} مل`}
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-lg font-black text-sky-200" dir="ltr">
              {data.waterCups} / {waterTargetCups} {isEnglish ? "cups" : "كوب"}
            </p>
            <p className="text-[10px] font-bold text-bone/50" dir="ltr">
              {(data.waterCups * WATER_CUP_ML / 1000).toFixed(2)} / {waterGoalLiters.toFixed(1)} L
            </p>
          </div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-300 to-blue-500 transition-all"
            style={{ width: `${Math.min(100, (data.waterCups / waterTargetCups) * 100)}%` }}
          />
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {Array.from({ length: waterTargetCups }, (_, index) => {
            const filled = index < data.waterCups;
            return (
              <button
                key={index}
                type="button"
                disabled={waterBusy}
                aria-pressed={filled}
                aria-label={`${isEnglish ? "Water cup" : "كوب مياه"} ${index + 1}`}
                onClick={() => void updateWaterCups(filled ? index : index + 1)}
                className={`grid aspect-square min-h-9 place-items-center rounded-xl border transition disabled:opacity-50 ${
                  filled
                    ? "border-sky-300/50 bg-sky-400/20 text-sky-200"
                    : "border-white/10 bg-white/[0.02] text-bone/35 hover:border-sky-300/35"
                }`}
              >
                {filled ? <Check size={15} /> : <Droplets size={14} />}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="min-w-0 text-[10px] font-bold text-bone/45">
            {isEnglish ? "Tap a cup or use + / − to update today's progress." : "علّم على الكوب أو استخدم + و− لتحديث تقدم اليوم."}
            {waterError && <span role="alert" className="mt-1 block text-red-300">{waterError}</span>}
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => void updateWaterCups(Math.max(0, data.waterCups - 1))}
              disabled={waterBusy || data.waterCups <= 0}
              aria-label={isEnglish ? "Remove one cup" : "إنقاص كوب"}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-bone/70 disabled:opacity-40"
            >
              <Minus size={16} />
            </button>
            <button
              type="button"
              onClick={() => void updateWaterCups(Math.min(waterTargetCups, data.waterCups + 1))}
              disabled={waterBusy || data.waterCups >= waterTargetCups}
              aria-label={isEnglish ? "Add one cup" : "إضافة كوب"}
              className="grid h-10 w-10 place-items-center rounded-full border border-sky-300/30 bg-sky-400/10 text-sky-200 disabled:opacity-40"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </section>
        {/* قسم تنبيهات شرب المياه الدورية */}
        <div className="mt-5 border-t border-sky-400/20 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-400/15 text-sky-300">
                <Bell size={15} />
              </span>
              <div>
                <h3 className="text-xs font-black text-sky-200">
                  {isEnglish ? "Water drinking reminders" : "تنبيهات شرب المياه الدورية"}
                </h3>
                <p className="text-[9px] font-bold text-bone/45">
                  {waterReminderInterval > 0
                    ? `${isEnglish ? WATER_REMINDER_TEXTS.en.nextReminderIn : WATER_REMINDER_TEXTS.ar.nextReminderIn} ${formatSeconds(waterReminderSecondsLeft)}`
                    : (isEnglish ? "Stay hydrated with periodic alerts" : "تنبيهات منتظمة لتذكيرك بشرب الماء")}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[0, ...WATER_REMINDER_INTERVALS].map((interval) => {
                const active = waterReminderInterval === interval;
                const label =
                  interval === 0
                    ? (isEnglish ? WATER_REMINDER_TEXTS.en.off : WATER_REMINDER_TEXTS.ar.off)
                    : interval === 60
                    ? (isEnglish ? WATER_REMINDER_TEXTS.en.every60 : WATER_REMINDER_TEXTS.ar.every60)
                    : (isEnglish ? WATER_REMINDER_TEXTS.en.every90 : WATER_REMINDER_TEXTS.ar.every90);
                return (
                  <button
                    key={interval}
                    type="button"
                    onClick={() => void changeWaterReminderInterval(interval as 0 | 60 | 90)}
                    className={`rounded-full border px-3 py-1.5 text-[9px] font-black transition ${
                      active
                        ? "border-sky-300/60 bg-sky-400/20 text-sky-200 shadow-sm"
                        : "border-white/10 bg-white/[0.02] text-bone/50 hover:border-sky-300/30"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={triggerWaterAlert}
                title={isEnglish ? WATER_REMINDER_TEXTS.en.testAlert : WATER_REMINDER_TEXTS.ar.testAlert}
                className="grid h-8 w-8 place-items-center rounded-full border border-sky-300/30 bg-sky-400/10 text-sky-200 transition hover:bg-sky-400/20"
                aria-label={isEnglish ? WATER_REMINDER_TEXTS.en.testAlert : WATER_REMINDER_TEXTS.ar.testAlert}
              >
                <BellRing size={14} />
              </button>
            </div>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
  <input
    type="email"
    value={reminderEmail}
    onChange={(e) => setReminderEmail(e.target.value)}
    placeholder={isEnglish ? "Email for reminders" : "البريد الإلكتروني للتنبيهات"}
    className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs text-white placeholder:text-white/40 focus:border-sky-400 focus:outline-none"
  />
  <button
    type="button"
    disabled={reminderSaving}
    onClick={() =>
      saveWaterReminderSettings(
        waterReminderInterval,
        reminderEmail
      )
    }
    className="shrink-0 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
  >
    {reminderSaving
      ? isEnglish
        ? "Saving..."
        : "جاري الحفظ..."
      : isEnglish
        ? "Save"
        : "حفظ"}
  </button>
</div>
          </div>

          {notificationPermission === "denied" && (
            <p className="mt-2 text-[9px] font-bold text-amber-300/80">
              {isEnglish ? WATER_REMINDER_TEXTS.en.notificationsBlocked : WATER_REMINDER_TEXTS.ar.notificationsBlocked}
            </p>
          )}
        </div>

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
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[11px] font-bold text-bone/65">
              {isEnglish ? "Body measurements in cm (optional)" : "مقاسات الجسم بالمازورة (سم) — اختياري"}
            </legend>
            <p className="mb-3 text-[10px] leading-5 text-bone/40">
              {isEnglish
                ? "Measure with the tape level and snug, without compressing the skin."
                : "قِس بالمازورة أفقياً دون شدّها على الجلد."}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {BODY_MEASUREMENT_FIELDS.map((field) => (
                <label key={field} className="text-[10px] font-bold text-bone/55">
                  {isEnglish ? BODY_MEASUREMENT_LABELS[field].en : BODY_MEASUREMENT_LABELS[field].ar}
                  <input
                    type="number"
                    min="1"
                    max={field === "armCm" ? "100" : field === "thighCm" ? "150" : "250"}
                    step="0.1"
                    inputMode="decimal"
                    value={bodyMeasurements[field]}
                    onChange={(event) => setBodyMeasurements((current) => ({ ...current, [field]: event.target.value }))}
                    className="field mt-1 !px-3 !py-2 text-xs"
                    placeholder="cm"
                  />
                </label>
              ))}
            </div>
          </fieldset>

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
                {BODY_MEASUREMENT_FIELDS.some((field) => c[field] !== null) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BODY_MEASUREMENT_FIELDS.filter((field) => c[field] !== null).map((field) => (
                      <span key={field} className="rounded-full border border-gold-500/20 bg-gold-500/[0.05] px-2.5 py-1 text-[9px] font-bold text-bone/65">
                        {isEnglish ? BODY_MEASUREMENT_LABELS[field].en : BODY_MEASUREMENT_LABELS[field].ar}: {c[field]} cm
                      </span>
                    ))}
                  </div>
                )}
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
{/* رحلة التحول طوال فترة الاشتراك */}
<section className="mt-6">
  <h3 className="text-xs font-black text-bone/60 mb-4">رحلة التحول طوال فترة الاشتراك</h3>

  {/* أسابيع/محطات */}
  {data.checkins.length > 0 && (
    <div className="mb-4">
      <h4 className="text-[10px] font-black text-bone/70 mb-2">أسابيع المحطات ({data.checkins.length})</h4>
      <div className="flex gap-2 overflow-x-auto">
        {data.checkins.map((c, i) => (
          <div key={c.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-2 min-w-[140px]">
            <p className="text-[9px] font-black text-bone/60">أسبوع {i + 1}</p>
            <p className="text-[10px] font-bold text-bone/70">{new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date(c.createdAt))}</p>
            <p className="text-[10px] font-black text-bone/55">{c.weight} كجم</p>
          </div>
        ))}
      </div>
    </div>
  )}
  {data.checkins.length === 0 && <p className="text-[10px] text-bone/40 mb-4">لا توجد متابعات بعد</p>}

  {/* مقارنة بين أي أسبوعين */}
  {data.checkins.length >= 2 && (
    <div className="mb-4">
      <h4 className="text-[10px] font-black text-bone/70 mb-2">مقارنة بين أسبوعين</h4>
      <div className="flex gap-2 items-center">
        <select value={selectedWeek1 ?? ""} onChange={(e) => setSelectedWeek1(e.target.value ? Number(e.target.value) : null)} className="field">
          <option value="">--اختر--</option>
          {data.checkins.map((c, i) => (<option key={c.id} value={i}>{i + 1}</option>))}
        </select>
        <span className="text-bone/40">—</span>
        <select value={selectedWeek2 ?? ""} onChange={(e) => setSelectedWeek2(e.target.value ? Number(e.target.value) : null)} className="field">
          <option value="">--اختر--</option>
          {data.checkins.map((c, i) => (<option key={c.id} value={i}>{i + 1}</option>))}
        </select>
      </div>
      {selectedWeek1 !== null && selectedWeek2 !== null && selectedWeek1 !== selectedWeek2 && (
        <p className="mt-2 text-[10px] font-bold text-bone/55">
          الأسبوع {selectedWeek1 + 1}: {data.checkins[selectedWeek1].weight} كجم — الأسبوع {selectedWeek2 + 1}: {data.checkins[selectedWeek2].weight} كجم
        </p>
      )}
    </div>
  )}

  {/* رفع صورة بمعاينة فورية وحالة انتظار مراجعة الكابتن */}
  <div>
    <h4 className="text-[10px] font-black text-bone/70 mb-2">رفع صورة للتحوّل</h4>
    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviewImage(String(ev.target?.result));
        setImagePendingReview(true);
        saveTransformationPhoto(String(ev.target?.result));
      };
      reader.readAsDataURL(file);
    }} />
   <button
  type="button"
  onClick={() => {
    const input = document.querySelector('input[type="file"]');
    if (input instanceof HTMLInputElement) {
      input.click();
    }
  }}
  className="btn-shine rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-4 py-2.5 text-[10px] font-black text-coal-950"
>
  {isEnglish ? "Upload Photo" : "رفع صورة"}
</button>
    {previewImage ? (
      <div className="mt-3">
        <img src={previewImage} alt="معاينة صورة التحوّل" className="rounded-xl w-full h-48 object-cover bg-white/[0.03]" />
        <p className="mt-2 text-[10px] font-bold text-gold-300">{isEnglish ? "Preview" : "معاينة"}</p>
        {imagePendingReview && <span className="inline-block mt-1 rounded-full px-2.5 py-1 text-[8px] font-black bg-amber-500/20 text-amber-300">في انتظار مراجعة الكابتن</span>}
      </div>
    ) : (
      <p className="mt-2 text-[10px] text-bone/40">لا توجد صورة بعد</p>
    )}
  </div>
  <div className="mt-4 space-y-4">
  {/* معرض رحلة التحول الدائم */}
  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
    <div className="mb-2 flex items-center justify-between">
      <h4 className="text-xs font-bold text-bone">رحلة التحول ({transformationGallery.length})</h4>
    </div>
    {transformationGallery.length === 0 ? (
      <p className="text-[11px] text-bone/60">لا توجد صور محفوظة بعد.</p>
    ) : (
      <div className="grid grid-cols-3 gap-2">
        {transformationGallery.map((item) => (
          <div key={item.id} className="relative overflow-hidden rounded-lg border border-white/10">
            <img
              src={item.image}
              alt="Transformation"
              className="h-24 w-full object-cover"
            />
            <button
              type="button"
              onClick={() => deleteTransformationPhoto(item.id)}
              className="mt-1 w-full bg-red-500/80 py-0.5 text-[10px] font-semibold text-white"
            >
              حذف
            </button>
          </div>
        ))}
      </div>
    )}
  </div>

  {/* متتبع دورة النوم */}
  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
    <h4 className="mb-2 text-xs font-bold text-bone">متتبع النوم</h4>
    <div className="flex items-center gap-2">
      <input
        type="number"
        step="0.5"
        min="0.5"
        max="24"
        value={sleepHoursInput}
        onChange={(e) => setSleepHoursInput(e.target.value)}
        className="w-20 rounded-md border border-white/15 bg-black/30 px-2 py-1 text-xs text-white"
        placeholder="ساعات"
      />
      <select
        value={sleepQualityInput}
        onChange={(e) => setSleepQualityInput(e.target.value as SleepEntry["quality"])}
        className="rounded-md border border-white/15 bg-black/30 px-2 py-1 text-xs text-white"
      >
        <option value="poor">ضعيف</option>
        <option value="fair">مقبول</option>
        <option value="good">جيد</option>
        <option value="great">ممتاز</option>
      </select>
      <button
        type="button"
        onClick={addSleepEntry}
        className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
      >
        إضافة
      </button>
    </div>
    {sleepLogs.length > 0 && (
      <div className="mt-2 space-y-1 text-[11px] text-bone/80">
        {sleepLogs.slice(0, 5).map((log) => (
          <div key={log.id} className="flex justify-between rounded bg-black/20 px-2 py-1">
            <span>{log.date}</span>
            <span>{log.hours} س — {log.quality}</span>
          </div>
        ))}
      </div>
    )}
  </div>
</div>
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
        <div className="fixed inset-0 z-[95] grid place-items-center bg-coal-950/85 p-4 backdrop-blur-sm" onClick={() => { setTodayChoiceOpen(false); setMealEditTarget(null); }}>
          <div className="w-full max-w-lg rounded-[1.75rem] border border-gold-500/25 bg-coal-900 p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-black">
                {mealEditTarget
                  ? mealEditTarget.mode === "replace"
                    ? (isEnglish ? `Replace: ${mealEditTarget.mealName}` : `استبدال: ${mealEditTarget.mealName}`)
                    : (isEnglish ? `Add to: ${mealEditTarget.mealName}` : `إضافة إلى: ${mealEditTarget.mealName}`)
                  : (isEnglish ? "What will you eat today?" : "هتاكل إيه النهاردة؟")}
              </h3>
              <button onClick={() => { setTodayChoiceOpen(false); setMealEditTarget(null); }} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-bone/60">×</button>
            </div>
            {!mealEditTarget && <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(["فطار","غداء","عشاء","سناك"] as const).map((type) => (
                <button key={type} type="button" onClick={() => setMealType(type)}
                  className={`rounded-xl border py-3 text-xs font-black ${mealType === type ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-bone/55"}`}>
                  {isEnglish ? ({ فطار: "Breakfast", غداء: "Lunch", عشاء: "Dinner", سناك: "Snack" } as const)[type] : type}
                </button>
              ))}
            </div>}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button onClick={() => { setTodayChoiceOpen(false); setFoodPicker(true); }} className="btn-shine rounded-2xl bg-gradient-to-l from-gold-300 to-gold-600 px-4 py-4 text-sm font-black text-coal-950">
                {isEnglish ? "Food library" : "مكتبة الأكل"}
              </button>
              <button onClick={() => { setTodayChoiceOpen(false); setRecipePicker(true); }} className="rounded-2xl border border-gold-500/40 px-4 py-4 text-sm font-black text-gold-300">
                {isEnglish ? "Recipe book" : "كتاب وصفات الأكل"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* منتقي الأطعمة من المكتبة */}
      <FoodPicker
        open={foodPicker}
        onClose={() => setFoodPicker(false)}
        foods={data.foodLibrary}
        mealName={mealEditTarget
          ? mealEditTarget.mode === "replace"
            ? (isEnglish ? `Replace ${mealEditTarget.mealName}` : `استبدل ${mealEditTarget.mealName}`)
            : (isEnglish ? `Add to ${mealEditTarget.mealName}` : `أضف إلى ${mealEditTarget.mealName}`)
          : (isEnglish ? "Add to today's log" : "أضف إلى سجل اليوم")}
        onPick={(food) => {
          setFoodPicker(false);
          const foodName = isEnglish ? food.nameEn || food.name : food.name;
          const grams = Number(window.prompt(
            isEnglish ? `How many grams of ${foodName}?` : `كم جرام من «${foodName}»؟`,
            "100",
          ) ?? "");
          if (Number.isFinite(grams) && grams > 0) {
            if (mealEditTarget) {
              const addedItem: DietItem = {
                foodId: food.id,
                name: foodName,
                grams,
                kcal: food.kcal,
                protein: food.protein,
                carbs: food.carbs,
                fats: food.fats,
              };
              const nextItems = mealEditTarget.mode === "replace"
                ? [addedItem]
                : [...mealEditTarget.items, addedItem];
              void persistDailyMeal(
                mealEditTarget.mealKey,
                mealEditTarget.mealName,
                nextItems,
                mealEditTarget.completed,
              );
            } else {
              void addLog({ kind: "food", foodId: food.id, grams, mealType });
            }
          }
          setMealEditTarget(null);
        }}
      />

      {/* منتقي الوصفات */}
      <RecipePicker
        open={recipePicker}
        onClose={() => setRecipePicker(false)}
        recipes={data.recipeBook}
        isEnglish={isEnglish}
        onPick={(recipe, grams) => {
          setRecipePicker(false);
          if (mealEditTarget) {
            const addedItem: DietItem = {
              foodId: null,
              name: isEnglish ? recipe.nameEn || recipe.name : recipe.name,
              grams,
              kcal: recipe.calories,
              protein: recipe.protein,
              carbs: recipe.carbs,
              fats: recipe.fats,
            };
            const nextItems = mealEditTarget.mode === "replace"
              ? [addedItem]
              : [...mealEditTarget.items, addedItem];
            void persistDailyMeal(
              mealEditTarget.mealKey,
              mealEditTarget.mealName,
              nextItems,
              mealEditTarget.completed,
            );
            setMealEditTarget(null);
          } else {
            void addLog({ kind: "recipe", recipeId: recipe.id, grams, mealType });
          }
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
      {waterAlertOpen && (
        <div
          className="fixed inset-0 z-[110] grid place-items-center bg-coal-950/85 p-4 backdrop-blur-sm"
          onClick={() => setWaterAlertOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[1.75rem] border border-sky-400/40 bg-coal-900 p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-sky-400/15 text-sky-300">
              <Droplets size={32} />
            </span>
            <h3 className="mt-4 text-lg font-black text-sky-200">
              {isEnglish ? WATER_REMINDER_TEXTS.en.title : WATER_REMINDER_TEXTS.ar.title}
            </h3>
            <p className="mt-2 text-xs font-bold leading-6 text-bone/70">
              {isEnglish ? WATER_REMINDER_TEXTS.en.body : WATER_REMINDER_TEXTS.ar.body}
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setWaterAlertOpen(false);
                  void updateWaterCups(data ? data.waterCups + 1 : 1);
                }}
                className="btn-shine w-full rounded-full bg-gradient-to-l from-sky-300 to-blue-600 py-3 text-xs font-black text-coal-950"
              >
                {isEnglish ? WATER_REMINDER_TEXTS.en.drinkNow : WATER_REMINDER_TEXTS.ar.drinkNow}
              </button>
              <button
                type="button"
                onClick={() => setWaterAlertOpen(false)}
                className="w-full rounded-full border border-white/10 py-2.5 text-xs font-bold text-bone/60 hover:border-white/25 hover:text-bone"
              >
                {isEnglish ? WATER_REMINDER_TEXTS.en.snooze : WATER_REMINDER_TEXTS.ar.snooze}
              </button>
            </div>
          </div>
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

  // مؤقت راحة أثناء التمرين (60/90/120 ثانية مع بدء/إيقاف مؤقت/إعادة ضبط واهتزاز وصوت عند الانتهاء)
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(90);
  const [timerTotalDuration, setTimerTotalDuration] = useState(90);
  const [restCompleteAlert, setRestCompleteAlert] = useState(false);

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

  // تشغيل العد التنازلي لمؤقت الراحة
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSecondsLeft((current) => {
        if (current <= 1) {
          setTimerRunning(false);
          playAlertTone("rest");
          triggerVibration([300, 150, 300, 150, 500]);
          setRestCompleteAlert(true);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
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

  function startRestTimer(duration: number) {
    setTimerTotalDuration(duration);
    setTimerSecondsLeft(duration);
    setRestSeconds(String(duration));
    setTimerRunning(true);
    setRestCompleteAlert(false);
  }

  function pauseRestTimer() {
    setTimerRunning(false);
  }

  function resumeRestTimer() {
    if (timerSecondsLeft > 0) {
      setTimerRunning(true);
    } else {
      startRestTimer(Number(restSeconds) || 90);
    }
  }

  function resetRestTimer() {
    setTimerRunning(false);
    const duration = Number(restSeconds) || 90;
    setTimerTotalDuration(duration);
    setTimerSecondsLeft(duration);
    setRestCompleteAlert(false);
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
        <div className="col-span-2 flex flex-col gap-2.5 sm:col-span-4 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-gold-500/15 text-gold-300">
                <Timer size={14} />
              </span>
              <div>
                <span className="text-[10px] font-black text-gold-300">
                  {isEnglish ? "Workout rest timer" : "مؤقت راحة التمرين"}
                </span>
                <span className="ml-2 font-mono text-xs font-black text-bone" dir="ltr">
                  {formatSeconds(timerSecondsLeft)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startRestTimer(sec)}
                  className={`rounded-full border px-2.5 py-1 text-[9px] font-black transition ${
                    timerTotalDuration === sec && (timerRunning || timerSecondsLeft > 0)
                      ? "border-gold-500/50 bg-gold-500/20 text-gold-200"
                      : "border-white/10 bg-white/[0.02] text-bone/50 hover:border-gold-500/30"
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {timerRunning ? (
              <button
                type="button"
                onClick={pauseRestTimer}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 py-2 text-[10px] font-black text-amber-200"
              >
                <Pause size={13} />
                {isEnglish ? "Pause" : "إيقاف مؤقت"}
              </button>
            ) : (
              <button
                type="button"
                onClick={resumeRestTimer}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 py-2 text-[10px] font-black text-emerald-200"
              >
                <Play size={13} />
                {isEnglish ? "Start / Resume" : "بدء / استئناف"}
              </button>
            )}
            <button
              type="button"
              onClick={resetRestTimer}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-[10px] font-black text-bone/65 hover:border-white/25 hover:text-bone"
              title={isEnglish ? "Reset" : "إعادة ضبط"}
            >
              <RotateCcw size={13} />
              {isEnglish ? "Reset" : "إعادة ضبط"}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-shine flex-[1.5] rounded-xl bg-gradient-to-l from-gold-300 to-gold-600 py-2 text-[10px] font-black text-coal-950 disabled:opacity-50"
            >
              {busy ? "…" : isEnglish ? "Save set / session" : "حفظ جلسة التمرين"}
            </button>
          </div>

          {restCompleteAlert && (
            <div className="flex items-center justify-between rounded-xl border border-gold-400/40 bg-gold-500/10 px-3 py-2 text-[10px] font-bold text-gold-200 animate-pulse">
              <span>{isEnglish ? "Rest time is up! Get ready for the next set 💪" : "خلص وقت الراحة! استعد للمجموعة القادمة 💪"}</span>
              <button
                type="button"
                onClick={() => setRestCompleteAlert(false)}
                className="text-gold-300 hover:text-white"
              >
                <X size={13} />
              </button>
            </div>
          )}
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

function Progress({ label, unit, value, target, remaining, big, isEnglish }: {
  label: string; unit: string; value: number; target: number; remaining: number; big?: boolean; isEnglish: boolean;
}) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const over = target > 0 && value > target;
  return (
    <div className={`rounded-2xl border p-3.5 ${big ? "border-gold-500/50 bg-gold-500/[0.08]" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[10px] font-black ${big ? "text-gold-300" : "text-bone/55"}`}>{label}</span>
        <span className="text-[9px] font-bold text-bone/40">
          {target > 0
            ? `${isEnglish ? "Target" : "المستهدف"}: ${target} ${unit}`
            : (isEnglish ? "Target not set" : "لم يُحدّد المستهدف")}
        </span>
      </div>
      <p className="mt-2 text-[9px] font-bold text-bone/40">
        {isEnglish ? "Consumed today" : "المستهلك اليوم"}
      </p>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className={`text-xl font-black tabular-nums ${over ? "text-red-300" : big ? "text-gold-300" : "text-bone"}`}>{Math.round(value)}</span>
        <span className="text-[10px] font-bold text-bone/40">{unit}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={`h-full rounded-full transition-all duration-500 ${over ? "bg-gradient-to-l from-red-400 to-red-500" : "bg-gradient-to-l from-gold-300 to-gold-600"}`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className={`mt-1.5 text-[10px] font-black ${over ? "text-red-300" : "text-emerald-300"}`}>
        {over
          ? (isEnglish ? `Over by ${Math.round(value - target)} ${unit}` : `تجاوزت بـ ${Math.round(value - target)} ${unit}`)
          : target > 0
            ? (isEnglish ? `Remaining: ${Math.round(remaining)} ${unit}` : `المتبقي: ${Math.round(remaining)} ${unit}`)
            : (isEnglish ? "No target set" : "لم يُحدّد المستهدف")}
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

function RecipePicker({ open, onClose, recipes, onPick, isEnglish }: {
  open: boolean; onClose: () => void; recipes: RecipeRow[];
  onPick: (recipe: RecipeRow, grams: number) => void;
  isEnglish: boolean;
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
  const categoryLabel = (category: string) => {
    if (!isEnglish) return category;
    const labels: Record<string, string> = {
      "إفطار": "Breakfast",
      "غداء": "Lunch",
      "عشاء": "Dinner",
      "سناك": "Snack",
      "حلويات دايت": "Diet desserts",
    };
    return labels[category] ?? category;
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto overscroll-contain bg-coal-950/85 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}>
      <div className="modal-sheet my-4 w-full max-w-2xl rounded-[1.5rem] border border-gold-500/25 bg-coal-900 p-5 sm:rounded-[1.75rem] sm:p-6"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-black">{isEnglish ? "Recipe book" : "كتاب الوصفات"}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-bone/60">
            <ChevronDown size={16} className="rotate-180" />
          </button>
        </div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} className="field mt-4" placeholder={isEnglish ? "Search recipes…" : "ابحث في الوصفات…"} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => setOpenCat(null)}
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-black transition ${!openCat ? "bg-gold-500 text-coal-950" : "border border-white/10 text-bone/55"}`}>
            {isEnglish ? "All" : "الكل"}
          </button>
          {cats.map((c) => (
            <button key={c} onClick={() => setOpenCat(openCat === c ? null : c)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-black transition ${openCat === c ? "bg-gold-500 text-coal-950" : "border border-white/10 text-bone/55"}`}>
              {categoryLabel(c)}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2">
          <span className="text-[11px] font-bold text-bone/55">{isEnglish ? "Portion size" : "كمية الحصة"}</span>
          <input type="number" min={10} value={grams} onChange={(e)=>setGrams(e.target.value)} className="field w-28 text-center text-xs" dir="ltr" />
          <span className="text-[10px] font-bold text-bone/40">{isEnglish ? "g" : "جم"}</span>
        </div>

        <div className="mt-4 max-h-[52vh] space-y-2 overflow-y-auto overscroll-contain pl-1">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-bone/40">{isEnglish ? "No recipes found." : "لا توجد وصفات مطابقة"}</p>
          ) : (
            filtered.map((recipe) => (
              <button key={recipe.id} onClick={() => onPick(recipe, Number(grams) || 100)}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2.5 text-start transition hover:border-gold-500/50 hover:bg-gold-500/[0.07] sm:px-4 sm:py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-300">
                  <BookOpen size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{isEnglish ? recipe.nameEn || recipe.name : recipe.name}</span>
                  <span className="mt-0.5 block text-[10px] font-bold text-bone/40">
                    {categoryLabel(recipe.category)} • {recipe.ingredients?.length ?? 0} {isEnglish ? "ingredients" : "مكونات"}
                  </span>
                </span>
                <span className="shrink-0 text-end">
                  <span className="block text-base font-black text-gold-300">{Math.round(recipe.calories)}</span>
                  <span className="block text-[9px] font-bold text-bone/35">{isEnglish ? "kcal" : "سعر"}</span>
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
