import { db } from "@/db";
import { intakes } from "@/db/schema";
import { BODY_MEASUREMENT_FIELDS, measurementErrorMessage, parseBodyMeasurements } from "@/lib/body-measurements";
import { ACTIVITY_LABELS, assessIntake, type ActivityKey, type IntakeGoal } from "@/lib/calories";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { desc } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INTAKE_GOALS: IntakeGoal[] = ["cut", "bulk", "performance"];

/** عام — إرسال تسجيل العميل وحساب بياناته المؤقتة */
export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const age = Number(body.age);
    const gender = body.gender === "female" ? "female" : "male";
    const language = String(body.language ?? "ar");
    const height = Number(body.height);
    const weight = Number(body.weight);
    const intakeGoal = String(body.goal ?? "") as IntakeGoal;
    const trainingDays = Number(body.trainingDays);
    const activityLevel = String(body.activityLevel ?? "") as ActivityKey;
    const neat = Number(body.neat ?? 0);
    const injuries = String(body.injuries ?? "").trim();
    const dietPreferences = String(body.dietPreferences ?? "").trim();
    const trainingType = body.trainingType === "online" ? "online" : "floor";
    const inbodyFile = typeof body.inbodyFile === "string" ? body.inbodyFile : null;
    const frontPhoto = typeof body.frontPhoto === "string" ? body.frontPhoto : null;
    const sidePhoto = typeof body.sidePhoto === "string" ? body.sidePhoto : null;
    const backPhoto = typeof body.backPhoto === "string" ? body.backPhoto : null;
    const paidAmount = Number(body.paidAmount ?? 0);
    const remainingAmount = Number(body.remainingAmount ?? 0);
    const remainingDue = Boolean(body.remainingDue);
    const floorPackageId = String(body.floorPackageId ?? "starter");
    const hasChronicCondition = Boolean(body.hasChronicCondition);
    const chronicDisease = String(body.chronicDisease ?? "").trim();
    const diabetesType = String(body.diabetesType ?? "").trim();
    const medications = String(body.medications ?? "").trim();
    const diagnosisDuration = String(body.diagnosisDuration ?? "").trim();
    const doctorPhone = String(body.doctorPhone ?? "").trim();
    const parsedMeasurements = parseBodyMeasurements(
      Object.fromEntries(BODY_MEASUREMENT_FIELDS.map((field) => [field, body[field]])),
      gender,
      true,
    );
    const FLOOR_PRICES: Record<string, number> = { starter: 499, transform: 1350, elite: 2600 };
    const floorPrice = FLOOR_PRICES[floorPackageId] ?? 499;
    const floorPaid = trainingType === "floor" ? Math.min(floorPrice, Math.max(0, paidAmount)) : 0;
    const floorRemaining = trainingType === "floor" ? Math.max(0, floorPrice - floorPaid) : 0;

    if (name.length < 2 || name.length > 100)
      return Response.json({ ok: false, error: "برجاء إدخال الاسم الكامل" }, { status: 400 });
    if (phone.length < 8)
      return Response.json({ ok: false, error: "برجاء إدخال رقم هاتف صحيح" }, { status: 400 });
    if (!Number.isFinite(age) || age < 15 || age > 100)
      return Response.json({ ok: false, error: "السن يجب أن يكون بين 15 و 100" }, { status: 400 });
    if (!Number.isFinite(weight) || weight < 20 || weight > 300)
      return Response.json({ ok: false, error: "برجاء إدخال وزن صحيح بالكيلوجرام" }, { status: 400 });
    if (!Number.isFinite(height) || height < 120 || height > 230)
      return Response.json({ ok: false, error: "برجاء إدخال طول صحيح بالسنتيمتر" }, { status: 400 });
    if (!parsedMeasurements.ok)
      return Response.json(
        { ok: false, error: measurementErrorMessage(parsedMeasurements.error, language) },
        { status: 400 },
      );
    if (!INTAKE_GOALS.includes(intakeGoal))
      return Response.json({ ok: false, error: "برجاء اختيار الهدف" }, { status: 400 });
    if (!Number.isFinite(trainingDays) || trainingDays < 1 || trainingDays > 7)
      return Response.json({ ok: false, error: "عدد أيام التمرين بين 1 و 7" }, { status: 400 });
    if (!Object.keys(ACTIVITY_LABELS).includes(activityLevel))
      return Response.json({ ok: false, error: "برجاء اختيار مستوى النشاط" }, { status: 400 });
    if (
      hasChronicCondition &&
      (!chronicDisease || !medications || !diagnosisDuration || !doctorPhone)
    )
      return Response.json({ ok: false, error: "برجاء استكمال بيانات الحالة الصحية والأدوية والطبيب" }, { status: 400 });

    const { base, adjustedTarget, macros } = assessIntake({
      age: Math.round(age),
      gender,
      weight,
      height,
      activityLevel,
      intakeGoal,
      trainingDays: Math.round(trainingDays),
    });

    const [row] = await db
      .insert(intakes)
      .values({
        name,
        phone,
        age: Math.round(age),
        gender,
        height,
        weight,
        goal: intakeGoal,
        trainingDays: Math.round(trainingDays),
        activityLevel,
        neat: Math.max(0, Math.round(neat)),
        injuries: injuries || null,
        dietPreferences: dietPreferences || null,
        bmr: base.bmr,
        tdee: base.tdee,
        targetCalories: adjustedTarget ?? 0,
        targetProtein: macros.protein,
        targetCarbs: macros.carbs,
        targetFats: macros.fats,
        targetsConfirmed: false,
        status: "new",
        trainingType,
        floorPackageId: trainingType === "floor" ? floorPackageId : null,
        inbodyFile,
        frontPhoto,
        sidePhoto,
        backPhoto,
        paidAmount: floorPaid,
        remainingAmount: floorRemaining,
        remainingDue,
        hasChronicCondition,
        chronicDisease: hasChronicCondition ? chronicDisease : null,
        diabetesType: hasChronicCondition && diabetesType ? diabetesType : null,
        medications: hasChronicCondition ? medications : null,
        diagnosisDuration: hasChronicCondition ? diagnosisDuration : null,
        doctorPhone: hasChronicCondition ? doctorPhone : null,
        ...parsedMeasurements.data,
      })
      .returning();

    return Response.json({
      ok: true,
      data: { id: row.id },
      message: "تم حفظ بياناتك بنجاح — سيتم إعداد خطتك من قبل الكابتن عبد الله",
    });
  } catch (error) {
    console.error("POST /api/intakes", error);
    return Response.json({ ok: false, error: "حدث خطأ غير متوقع" }, { status: 500 });
  }
}

/** للمدرب — قائمة المتدربين مع الفلترة والبحث */
export async function GET(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    await ensureSchema();
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const status = url.searchParams.get("status");

    let query = db.select().from(intakes).orderBy(desc(intakes.createdAt)).$dynamic();
    // ملاحظة: البحث والفلترة يتم على النتائج (الحجم صغير — كل المتدربين)
    const rows = await query;
    const filtered = rows.filter((r) => {
      if (status && status !== "all" && r.status !== status) return false;
      if (q && !r.name.includes(q) && !r.phone.includes(q)) return false;
      return true;
    });
    return Response.json({ ok: true, data: filtered });
  } catch (error) {
    console.error("GET /api/intakes", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
