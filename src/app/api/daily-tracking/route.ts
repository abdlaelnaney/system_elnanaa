import { db } from "@/db";
import {
  dailyMealStates,
  dailyWaterLogs,
  dietPlans,
  intakes,
  subscriptions,
  workoutPlans,
} from "@/db/schema";
import type { DietItem } from "@/lib/plans";
import { ensureSchema } from "@/lib/ensure-schema";
import { getCairoDateKey } from "@/lib/date";
import { getWaterTargetCups, resolveWaterGoalLiters } from "@/lib/water";
import { and, desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizedPhone(value: string) {
  return value.replace(/\s+/g, "");
}

function parseItems(value: unknown): DietItem[] | null {
  if (!Array.isArray(value) || value.length > 30) return null;
  const items: DietItem[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") return null;
    const item = candidate as Record<string, unknown>;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const grams = Number(item.grams);
    const kcal = Number(item.kcal);
    const protein = Number(item.protein);
    const carbs = Number(item.carbs);
    const fats = Number(item.fats);
    const foodId = item.foodId === null ? null : Number(item.foodId);
    if (
      name.length < 1 ||
      name.length > 120 ||
      !Number.isFinite(grams) ||
      grams <= 0 ||
      grams > 5000 ||
      !Number.isFinite(kcal) ||
      kcal < 0 ||
      kcal > 4000 ||
      !Number.isFinite(protein) ||
      protein < 0 ||
      protein > 1000 ||
      !Number.isFinite(carbs) ||
      carbs < 0 ||
      carbs > 1000 ||
      !Number.isFinite(fats) ||
      fats < 0 ||
      fats > 1000 ||
      (foodId !== null && (!Number.isInteger(foodId) || foodId <= 0))
    ) {
      return null;
    }
    items.push({ foodId, name, grams, kcal, protein, carbs, fats });
  }
  return items;
}

export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const intakeId = Number(body?.intakeId);
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    if (!Number.isInteger(intakeId) || intakeId <= 0 || phone.length < 8) {
      return Response.json({ ok: false, error: "بيانات الدخول غير صالحة" }, { status: 400 });
    }

    const [intake] = await db.select().from(intakes).where(eq(intakes.id, intakeId)).limit(1);
    if (!intake || normalizedPhone(intake.phone) !== normalizedPhone(phone)) {
      return Response.json({ ok: false, error: "رقم المتدرب أو الهاتف غير صحيح" }, { status: 404 });
    }

    if (body?.action === "water") {
      const cups = typeof body?.cups === "number" ? body.cups : NaN;
      let [dietPlan] = await db
        .select({ notes: dietPlans.notes })
        .from(dietPlans)
        .where(and(eq(dietPlans.intakeId, intake.id), eq(dietPlans.status, "confirmed")))
        .orderBy(desc(dietPlans.createdAt))
        .limit(1);
      if (!dietPlan) {
        [dietPlan] = await db
          .select({ notes: dietPlans.notes })
          .from(dietPlans)
          .where(and(eq(dietPlans.clientName, intake.name), eq(dietPlans.status, "confirmed")))
          .orderBy(desc(dietPlans.createdAt))
          .limit(1);
      }
      let [workoutPlan] = await db
        .select({ notes: workoutPlans.notes })
        .from(workoutPlans)
        .where(eq(workoutPlans.intakeId, intake.id))
        .orderBy(desc(workoutPlans.createdAt))
        .limit(1);
      if (!workoutPlan) {
        [workoutPlan] = await db
          .select({ notes: workoutPlans.notes })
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
      const maxCups = getWaterTargetCups(waterGoalLiters);
      const loggedDate = getCairoDateKey();
      const [existingWaterLog] = await db
        .select({ cups: dailyWaterLogs.cups })
        .from(dailyWaterLogs)
        .where(and(eq(dailyWaterLogs.intakeId, intakeId), eq(dailyWaterLogs.loggedDate, loggedDate)))
        .limit(1);
      const maxAllowed = Math.max(maxCups, existingWaterLog?.cups ?? 0);
      if (!Number.isInteger(cups) || cups < 0 || cups > maxAllowed) {
        return Response.json({ ok: false, error: "بيانات الكوب غير صحيحة" }, { status: 400 });
      }
      const [row] = await db
        .insert(dailyWaterLogs)
        .values({ intakeId, loggedDate, cups, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [dailyWaterLogs.intakeId, dailyWaterLogs.loggedDate],
          set: { cups, updatedAt: new Date() },
        })
        .returning();
      return Response.json({ ok: true, data: row });
    }

    if (body?.action === "water-reminder") {
      const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
      const interval = Number(body?.interval);
      const validInterval = Number.isInteger(interval) && interval >= 0 ? interval : 0;

     if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        return Response.json({ ok: false, error: "البريد الإلكتروني غير صالح" }, { status: 400 });
      }

     const updatedRows = await db
  .update(subscriptions)
  .set({
    ...(rawEmail ? { email: rawEmail } : {}),
    waterReminderInterval: validInterval,
  })
  .where(eq(subscriptions.phone, intake.phone))
  .returning();


if (updatedRows.length === 0) {
  await db.insert(subscriptions).values({
    name: intake.name || "Client",
    phone: intake.phone,
    email: rawEmail || "",
    gender: intake.gender || "male",
    age: Number(intake.age) || 0,
    weight: Number(intake.weight) || 0,
    height: Number(intake.height) || 0,
    goal: intake.goal || "general",
    packageId: "default",
    paymentMethod: "manual",
    paymentReference: "portal-water-reminder",
    waterReminderInterval: validInterval,
  } as any);
}
      return Response.json({
        ok: true,
        email: rawEmail || undefined,
        waterReminderInterval: validInterval,
      });
    }

    if (body?.action === "restore") {
      if (intake.status !== "active" || !intake.targetsConfirmed) {
        return Response.json({ ok: false, error: "استعادة الخطة متاحة بعد تفعيل الاشتراك وتحديد الأهداف" }, { status: 403 });
      }
      const dietPlanId = Number(body.dietPlanId);
      if (!Number.isInteger(dietPlanId) || dietPlanId <= 0) {
        return Response.json({ ok: false, error: "الخطة الغذائية غير صالحة" }, { status: 400 });
      }
      let [plan] = await db
        .select({ id: dietPlans.id })
        .from(dietPlans)
        .where(and(
          eq(dietPlans.id, dietPlanId),
          eq(dietPlans.intakeId, intake.id),
          eq(dietPlans.status, "confirmed"),
        ))
        .limit(1);
      if (!plan) {
        [plan] = await db
          .select({ id: dietPlans.id })
          .from(dietPlans)
          .where(and(
            eq(dietPlans.id, dietPlanId),
            eq(dietPlans.clientName, intake.name),
            eq(dietPlans.status, "confirmed"),
          ))
          .limit(1);
      }
      if (!plan) {
        return Response.json({ ok: false, error: "الخطة الغذائية غير موجودة لحسابك" }, { status: 404 });
      }
      await db
        .delete(dailyMealStates)
        .where(
          and(
            eq(dailyMealStates.intakeId, intake.id),
            eq(dailyMealStates.dietPlanId, dietPlanId),
            eq(dailyMealStates.loggedDate, getCairoDateKey()),
          ),
        );
      return Response.json({ ok: true });
    }

    if (body?.action !== "meal") {
      return Response.json({ ok: false, error: "نوع التحديث غير مدعوم" }, { status: 400 });
    }
    if (intake.status !== "active" || !intake.targetsConfirmed) {
      return Response.json({ ok: false, error: "تخصيص الوجبات متاح بعد تفعيل الاشتراك وتحديد الأهداف" }, { status: 403 });
    }

    const dietPlanId = Number(body.dietPlanId);
    const mealKey = typeof body.mealKey === "string" ? body.mealKey.trim() : "";
    const mealName = typeof body.mealName === "string" ? body.mealName.trim() : "";
    const completed = body.completed;
    const removed = body.removed === true;
    const items = parseItems(body.items);
    if (
      !Number.isInteger(dietPlanId) ||
      dietPlanId <= 0 ||
      mealKey.length < 1 ||
      mealKey.length > 120 ||
      mealName.length < 1 ||
      mealName.length > 120 ||
      typeof completed !== "boolean" ||
      (body.removed !== undefined && typeof body.removed !== "boolean") ||
      (removed && (completed || items?.length !== 0)) ||
      !items
    ) {
      return Response.json({ ok: false, error: "بيانات الوجبة غير صالحة" }, { status: 400 });
    }

    let [plan] = await db
      .select()
      .from(dietPlans)
      .where(and(
        eq(dietPlans.id, dietPlanId),
        eq(dietPlans.intakeId, intake.id),
        eq(dietPlans.status, "confirmed"),
      ))
      .limit(1);
    if (!plan) {
      [plan] = await db
        .select()
        .from(dietPlans)
        .where(and(
          eq(dietPlans.id, dietPlanId),
          eq(dietPlans.clientName, intake.name),
          eq(dietPlans.status, "confirmed"),
        ))
        .limit(1);
    }
    if (!plan) {
      return Response.json({ ok: false, error: "الخطة الغذائية غير موجودة لحسابك" }, { status: 404 });
    }
    const planMeals = plan.meals ?? [];
    const mealIndex = planMeals.findIndex(
      (meal, index) => (meal.id || `meal-${index}`) === mealKey && meal.name === mealName,
    );
    if (mealIndex < 0) {
      return Response.json({ ok: false, error: "الوجبة غير موجودة في خطتك الحالية" }, { status: 404 });
    }

    const loggedDate = getCairoDateKey();
    const [row] = await db
      .insert(dailyMealStates)
      .values({
        intakeId,
        dietPlanId,
        loggedDate,
        mealKey,
        mealName,
        items,
        completed,
        removed,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          dailyMealStates.intakeId,
          dailyMealStates.dietPlanId,
          dailyMealStates.loggedDate,
          dailyMealStates.mealKey,
        ],
        set: { mealName, items, completed, removed, updatedAt: new Date() },
      })
      .returning();
    return Response.json({ ok: true, data: row });
  } catch (error) {
    console.error("POST /api/daily-tracking", error);
    return Response.json({ ok: false, error: "تعذّر حفظ التحديث اليومي" }, { status: 500 });
  }
}
