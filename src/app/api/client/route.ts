import { db } from "@/db";
import { checkins, dietPlans, foods, intakes, mealLogs, recipes, workoutPlans } from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { and, desc, eq, gte } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function today(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * بوابة العميل — الدخول برقم المتدرب ورقم الهاتف المسجل.
 *
 * الصلاحيات:
 * - دائم: بيانات العميل + الخطط + المتابعات
 * - فقط عند (اشتراك نشط + أهداف محددة من المدرب):
 *   مكتبة الأكل + كتاب الوصفات + سجل الوجبات اليومي
 */
export async function GET(req: Request) {
  try {
    await ensureSchema();
    const url = new URL(req.url);
    const id = Number(url.searchParams.get("id"));
    const phone = (url.searchParams.get("phone") ?? "").trim();

    if (!Number.isInteger(id) || id <= 0 || phone.length < 8) {
      return Response.json(
        { ok: false, error: "أدخل رقم المتدرب ورقم هاتفك المسجّل" },
        { status: 400 },
      );
    }

    const [intake] = await db
      .select()
      .from(intakes)
      .where(eq(intakes.id, id))
      .limit(1);

    if (!intake || intake.phone.replace(/\s+/g, "") !== phone.replace(/\s+/g, "")) {
      return Response.json(
        { ok: false, error: "المعرّف أو رقم الهاتف غير صحيح — تأكد من البيانات المسجّلة" },
        { status: 404 },
      );
    }

    const [dietPlan] = await db
      .select()
      .from(dietPlans)
      .where(eq(dietPlans.clientName, intake.name))
      .limit(1);

    const [workoutPlan] = await db
      .select()
      .from(workoutPlans)
      .where(eq(workoutPlans.clientName, intake.name))
      .limit(1);

    const followups = await db
      .select()
      .from(checkins)
      .where(eq(checkins.intakeId, intake.id));
    followups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    // هل المكتبات مفتوحة لهذا العميل؟
    const unlocked = intake.status === "active" && intake.targetsConfirmed;

    let foodLibrary: unknown[] = [];
    let recipeBook: unknown[] = [];
    let todayLogs: unknown[] = [];
    let todayTotals = { calories: 0, protein: 0, carbs: 0, fats: 0 };

    if (unlocked) {
      foodLibrary = await db.select().from(foods).orderBy(foods.category, foods.name).limit(300);
      recipeBook = await db
        .select()
        .from(recipes)
        .orderBy(desc(recipes.createdAt))
        .limit(100);

      todayLogs = await db
        .select()
        .from(mealLogs)
        .where(and(eq(mealLogs.intakeId, intake.id), eq(mealLogs.loggedDate, today())))
        .orderBy(desc(mealLogs.createdAt));

      for (const log of todayLogs as { calories: number; protein: number; carbs: number; fats: number }[]) {
        todayTotals.calories += log.calories;
        todayTotals.protein += log.protein;
        todayTotals.carbs += log.carbs;
        todayTotals.fats += log.fats;
      }
      todayTotals = {
        calories: Math.round(todayTotals.calories),
        protein: Math.round(todayTotals.protein),
        carbs: Math.round(todayTotals.carbs),
        fats: Math.round(todayTotals.fats),
      };
    }

    return Response.json({
      ok: true,
      data: {
        intake,
        dietPlan: dietPlan ?? null,
        workoutPlan: workoutPlan ?? null,
        checkins: followups,
        unlocked,
        unlockReason:
          intake.status !== "active"
            ? "المكتبات متاحة للمشتركين بعد تفعيل الباقة من قبل الكابتن."
            : !intake.targetsConfirmed
              ? "المكتبات متاحة بعد أن يحدد الكابتن سعراتك اليومية والماكروز الخاصة بك."
              : null,
        foodLibrary,
        recipeBook,
        todayLogs,
        todayTotals,
      },
    });
  } catch (error) {
    console.error("GET /api/client", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
