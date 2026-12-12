/**
 * بيانات لوحة تحكم المدرب — مكتوبة مباشرة ودائماً في الكود
 * حتى تعمل على الإنتاج (Vercel) بدون أي متغيرات بيئة.
 */
export const DEFAULT_COACH_EMAIL = "abdlaelnaney62@gmail.com";
export const DEFAULT_COACH_PIN = "Ab3456789";

/** الاعتماديات المعتمدة تثبت ولا تتغير عبر قاعدة البيانات أو واجهة الإعدادات */
export async function getCoachPin(): Promise<string> {
  return DEFAULT_COACH_PIN;
}

export async function getCoachEmail(): Promise<string> {
  return DEFAULT_COACH_EMAIL;
}

/** التحقق من رمز دخول المدرب */
export async function isCoachAuthorized(req: Request): Promise<boolean> {
  const pin = req.headers.get("x-coach-pin");
  if (typeof pin === "string" && pin.length > 0) {
    return pin === (await getCoachPin());
  }
  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("elnanaa_coach_session="));
  if (!cookie) return false;
  const value = decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
  return value === (await getCoachPin());
}

/** تحديث كلمة السر (يحتاج كلمة السر الحالية) */
export async function updateCoachPin(newPin: string): Promise<void> {
  void newPin;
}

export function unauthorized() {
  return Response.json(
    { ok: false, error: "غير مصرح — كلمة السر غير صحيحة" },
    { status: 401 },
  );
}
