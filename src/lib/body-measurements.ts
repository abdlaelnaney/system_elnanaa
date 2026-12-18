export const BODY_MEASUREMENT_FIELDS = [
  "waistCm",
  "abdomenCm",
  "hipsCm",
  "chestCm",
  "armCm",
  "thighCm",
] as const;

export type BodyMeasurementField = (typeof BODY_MEASUREMENT_FIELDS)[number];
export type BodyMeasurements = Record<BodyMeasurementField, number | null>;

const MEASUREMENT_LIMITS: Record<BodyMeasurementField, number> = {
  waistCm: 250,
  abdomenCm: 250,
  hipsCm: 250,
  chestCm: 250,
  armCm: 100,
  thighCm: 150,
};

export function parseBodyMeasurements(
  values: Record<string, unknown>,
  gender: string,
  requireFemaleBaseline: boolean,
):
  | { ok: true; data: BodyMeasurements }
  | { ok: false; error: "required-female" | "invalid" } {
  const data = {} as BodyMeasurements;

  for (const field of BODY_MEASUREMENT_FIELDS) {
    const raw = values[field];
    if (raw === undefined || raw === null || raw === "") {
      data[field] = null;
      continue;
    }

    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0 || value > MEASUREMENT_LIMITS[field]) {
      return { ok: false, error: "invalid" };
    }
    data[field] = Math.round(value * 10) / 10;
  }

  if (
    requireFemaleBaseline &&
    gender === "female" &&
    (!data.waistCm || !data.abdomenCm || !data.hipsCm)
  ) {
    return { ok: false, error: "required-female" };
  }

  return { ok: true, data };
}

export function measurementErrorMessage(
  error: "required-female" | "invalid",
  language: string,
): string {
  if (language === "en") {
    return error === "required-female"
      ? "For female registrations, waist, abdomen, and hip measurements are required."
      : "Enter valid body measurements in centimeters.";
  }
  return error === "required-female"
    ? "للتسجيل كأنثى، يجب إدخال مقاسات الخصر والبطن والورك بالسنتيمتر."
    : "برجاء إدخال مقاسات صحيحة بالسنتيمتر.";
}
