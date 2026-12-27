import { db } from "@/db";
import {
  checkins,
  dailyMealStates,
  dailyWaterLogs,
  dietPlans,
  exercises,
  foods,
  intakes,
  mealLogs,
  recipes,
  subscriptions, // <-- أضف السطر ده
  workoutPlans,
  workoutProgress,
} from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { getCairoDateKey } from "@/lib/date";
import { resolveWaterGoalLiters } from "@/lib/water";
import { and, desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

    let [dietPlan] = await db
      .select()
      .from(dietPlans)
      .where(and(eq(dietPlans.intakeId, intake.id), eq(dietPlans.status, "confirmed")))
      .orderBy(desc(dietPlans.createdAt))
      .limit(1);
    if (!dietPlan) {
      [dietPlan] = await db
        .select()
        .from(dietPlans)
        .where(and(eq(dietPlans.clientName, intake.name), eq(dietPlans.status, "confirmed")))
        .orderBy(desc(dietPlans.createdAt))
        .limit(1);
    }

    let [workoutPlan] = await db
      .select()
      .from(workoutPlans)
      .where(eq(workoutPlans.intakeId, intake.id))
      .orderBy(desc(workoutPlans.createdAt))
      .limit(1);
    if (!workoutPlan) {
      [workoutPlan] = await db
        .select()
        .from(workoutPlans)
        .where(eq(workoutPlans.clientName, intake.name))
        .orderBy(desc(workoutPlans.createdAt))
        .limit(1);
    }
    const waterGoalLiters = resolveWaterGoalLiters({
      liters: intake.waterGoalLiters,
      manuallySet: intake.waterGoalSet,
      notes: [dietPlan?.notes, workoutPlan?.notes, intake.dietPreferences],
    });
    const exerciseRows = await db
      .select({
        id: exercises.id,
        name: exercises.name,
        muscleGroup: exercises.muscleGroup,
        videoUrl: exercises.videoUrl,
      })
      .from(exercises);
    const exerciseById = new Map(exerciseRows.map((exercise) => [exercise.id, exercise]));
    const exerciseByName = new Map(exerciseRows.map((exercise) => [exercise.name.toLowerCase(), exercise]));
    const clientWorkoutPlan = workoutPlan
      ? {
          ...workoutPlan,
          days: workoutPlan.days.map((day) => ({
            ...day,
            entries: day.entries.map((entry) => {
              const libraryExercise =
                (entry.exerciseId ? exerciseById.get(entry.exerciseId) : undefined) ??
                exerciseByName.get(entry.name.toLowerCase());
              return {
                ...entry,
                name: libraryExercise?.name ?? entry.name,
                muscleGroup: libraryExercise?.muscleGroup ?? entry.muscleGroup,
                videoUrl: libraryExercise?.videoUrl ?? null,
              };
            }),
          })),
        }
      : null;

    const followups = await db
      .select()
      .from(checkins)
      .where(eq(checkins.intakeId, intake.id));
    followups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const progressLogs = await db
      .select()
      .from(workoutProgress)
      .where(eq(workoutProgress.intakeId, intake.id))
      .orderBy(desc(workoutProgress.createdAt))
      .limit(300);

    const loggedDate = getCairoDateKey();
    const [waterLog] = await db
      .select()
      .from(dailyWaterLogs)
      .where(and(eq(dailyWaterLogs.intakeId, intake.id), eq(dailyWaterLogs.loggedDate, loggedDate)))
      .limit(1);
    const dailyMealRows = dietPlan
      ? await db
          .select()
          .from(dailyMealStates)
          .where(
            and(
              eq(dailyMealStates.intakeId, intake.id),
              eq(dailyMealStates.dietPlanId, dietPlan.id),
              eq(dailyMealStates.loggedDate, loggedDate),
            ),
          )
      : [];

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
        .where(and(eq(mealLogs.intakeId, intake.id), eq(mealLogs.loggedDate, loggedDate)))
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

    const [subscriptionRow] = await db
  .select({
    email: subscriptions.email,
    waterReminderInterval: subscriptions.waterReminderInterval,
  })
  .from(subscriptions)
  .where(eq(subscriptions.phone, intake.phone))
  .orderBy(desc(subscriptions.id))
  .limit(1);

    return Response.json({
      ok: true,
      data: {
        intake,
        dietPlan: dietPlan ?? null,
        workoutPlan: clientWorkoutPlan,
        waterGoalLiters,
        workoutProgress: progressLogs,
        dailyMealStates: dailyMealRows,
        waterCups: waterLog?.cups ?? 0,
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
     waterReminderInterval: subscriptionRow?.waterReminderInterval ?? 0,
        waterReminderEmail: subscriptionRow?.email ?? "",
       },
    });
  } catch (error) {
    console.error("GET /api/client", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
