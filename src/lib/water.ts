export const WATER_CUP_ML = 250;
export const DEFAULT_WATER_GOAL_LITERS = 2.5;

export const WATER_REMINDER_INTERVALS = [60, 90] as const;
export type WaterReminderInterval = (typeof WATER_REMINDER_INTERVALS)[number];

export const WATER_REMINDER_TEXTS = {
  ar: {
    title: "تذكير بشرب المياه 💧",
    body: "حافظ على ترطيب جسمك واشرب كوباً من الماء (250 مل) الآن.",
    drinkNow: "شربت كوباية (+1)",
    snooze: "لاحقاً",
    every60: "كل 60 دقيقة",
    every90: "كل 90 دقيقة",
    off: "متوقف",
    notificationsEnabled: "إشعارات المتصفح مفعّلة",
    enableNotifications: "تفعيل إشعارات المتصفح",
    notificationsBlocked: "الإشعارات محجوبة — سيعمل التنبيه داخل الصفحة",
    testAlert: "تجربة التنبيه",
    nextReminderIn: "التنبيه القادم خلال",
  },
  en: {
    title: "Water reminder 💧",
    body: "Time to drink a cup of water (250 ml) to stay hydrated and energized.",
    drinkNow: "Drank a cup (+1)",
    snooze: "Later",
    every60: "Every 60 min",
    every90: "Every 90 min",
    off: "Off",
    notificationsEnabled: "Browser notifications enabled",
    enableNotifications: "Enable browser notifications",
    notificationsBlocked: "Notifications blocked — in-page alert active",
    testAlert: "Test alert",
    nextReminderIn: "Next reminder in",
  },
} as const;

export function getWaterTargetCups(liters: number): number {
  const safeLiters = Number.isFinite(liters) && liters > 0 ? liters : DEFAULT_WATER_GOAL_LITERS;
  return Math.max(1, Math.ceil((safeLiters * 1000) / WATER_CUP_ML));
}

export function parseWaterGoalLiters(notes: string | null | undefined): number | null {
  if (!notes) return null;
  const normalized = notes
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[٫٬]/g, ".")
    .replace(/(\d),(\d)/g, "$1.$2");
  const match = normalized.match(/(?:^|[^A-Za-z0-9])(\d+(?:\.\d+)?)\s*(لتر|ليتر|liters?|litres?|l)(?![A-Za-z])/i);
  if (!match) return null;
  const liters = Number(match[1]);
  return Number.isFinite(liters) && liters >= 0.5 && liters <= 10 ? liters : null;
}

export function resolveWaterGoalLiters({
  liters,
  manuallySet,
  notes,
}: {
  liters: number | null | undefined;
  manuallySet: boolean | null | undefined;
  notes: Array<string | null | undefined>;
}): number {
  const safeStoredGoal =
    typeof liters === "number" && Number.isFinite(liters) && liters >= 0.5 && liters <= 10
      ? liters
      : DEFAULT_WATER_GOAL_LITERS;
  if (manuallySet || safeStoredGoal !== DEFAULT_WATER_GOAL_LITERS) return safeStoredGoal;

  for (const note of notes) {
    const extracted = parseWaterGoalLiters(note);
    if (extracted !== null) return extracted;
  }
  return safeStoredGoal;
}
