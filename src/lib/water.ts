export const WATER_CUP_ML = 250;
export const DEFAULT_WATER_GOAL_LITERS = 2.5;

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
