import { db } from "@/db";
import { foods, intakes, mealLogs, recipes } from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { and, desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function today(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** يتحقق أن العميل صاحب المعرّف + أن اشتراكه نشط وأهدافه محددة */
async function verifyUnlocked(intakeId: number, phone: string) {
  const [intake] = await db
    .select()
    .from(intakes)
    .where(eq(intakes.id, intakeId))
    .limit(1);
  if (!intake || intake.phone.replace(/\s+/g, "") !== phone.replace(/\s+/g, "")) {
    return { ok: false as const, error: "بيانات الدخول غير صحيحة", status: 404 };
  }
  if (intake.status !== "active") {
    return { ok: false as const, error: "المكتبات متاحة للمشتركين النشطين فقط بعد تفعيل الباقة", status: 403 };
  }
  if (!intake.targetsConfirmed) {
    return { ok: false as const, error: "لم يحدد الكابتن أهدافك بعد (السعرات والماكروز) — ستفتح المكتبة فور تحديدها", status: 403 };
  }
  return { ok: true as const, intake };
}

/**
 * إضافة وجبة/صنف إلى سجل اليوم — يخصم من رصيد العميل اليومي.
 * يقبل: نوع food (من مكتبة الأكل بالجرام) أو recipe (وجبة كاملة من كتاب الوصفات)
 */
export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const intakeId = Number(body.intakeId);
    const phone = String(body.phone ?? "");
    const kind = String(body.kind ?? "food");
    const mealType = ["فطار","غداء","عشاء","سناك"].includes(String(body.mealType)) ? String(body.mealType) : "سناك";

    if (!Number.isInteger(intakeId) || intakeId <= 0) {
      return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
    }
    const gate = await verifyUnlocked(intakeId, phone);
    if (!gate.ok) {
      return Response.json({ ok: false, error: gate.error }, { status: gate.status });
    }

    let name = "";
    let grams: number | null = null;
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fats = 0;

    if (kind === "recipe") {
      const recipeId = Number(body.recipeId);
      const [recipe] = await db.select().from(recipes).where(eq(recipes.id, recipeId)).limit(1);
      if (!recipe) {
        return Response.json({ ok: false, error: "الوصفة غير موجودة" }, { status: 404 });
      }
      name = recipe.name;
      const amount = Number(body.grams ?? 100);
      grams = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 10) / 10 : 100;
      const factor = grams / 100;
      calories = Math.round(recipe.calories * factor * 10) / 10;
      protein = Math.round(recipe.protein * factor * 10) / 10;
      carbs = Math.round(recipe.carbs * factor * 10) / 10;
      fats = Math.round(recipe.fats * factor * 10) / 10;
    } else {
      const foodId = Number(body.foodId);
      const amount = Number(body.grams);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 3000) {
        return Response.json({ ok: false, error: "كمية الصنف يجب أن تكون بين 1 و 3000 جرام" }, { status: 400 });
      }
      const [food] = await db.select().from(foods).where(eq(foods.id, foodId)).limit(1);
      if (!food) {
        return Response.json({ ok: false, error: "الصنف غير موجود" }, { status: 404 });
      }
      name = food.name;
      grams = Math.round(amount * 10) / 10;
      const f = grams / 100;
      calories = Math.round(food.kcal * f * 10) / 10;
      protein = Math.round(food.protein * f * 10) / 10;
      carbs = Math.round(food.carbs * f * 10) / 10;
      fats = Math.round(food.fats * f * 10) / 10;
    }

    const [row] = await db
      .insert(mealLogs)
      .values({
        intakeId,
        loggedDate: today(),
        kind: kind === "recipe" ? "recipe" : "food",
        mealType,
        name,
        grams,
        calories,
        protein,
        carbs,
        fats,
      })
      .returning();

    return Response.json({
      ok: true,
      data: { id: row.id },
      message: `تمت إضافة «${name}» — خُصمت ${Math.round(calories)} سعرة من رصيدك اليومي`,
    });
  } catch (error) {
    console.error("POST /api/meal-log", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}

/** تعديل كمية وجبة وساعة تصنيفها مع إعادة حساب السعرات والماكروز فوراً */
export async function PATCH(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const logId = Number(body.id);
    const intakeId = Number(body.intakeId);
    const phone = String(body.phone ?? "");
    const grams = Number(body.grams);
    const mealType = String(body.mealType ?? "");
    if (!Number.isInteger(logId) || !Number.isInteger(intakeId) || !Number.isFinite(grams) || grams <= 0) {
      return Response.json({ ok: false, error: "بيانات الكمية غير صالحة" }, { status: 400 });
    }
    const gate = await verifyUnlocked(intakeId, phone);
    if (!gate.ok) return Response.json({ ok: false, error: gate.error }, { status: gate.status });

    const [existing] = await db
      .select()
      .from(mealLogs)
      .where(and(eq(mealLogs.id, logId), eq(mealLogs.intakeId, intakeId)))
      .limit(1);
    if (!existing) return Response.json({ ok: false, error: "السجل غير موجود" }, { status: 404 });

    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fats = 0;
    if (existing.kind === "recipe") {
      const [recipe] = await db.select().from(recipes).where(eq(recipes.name, existing.name)).limit(1);
      if (!recipe) return Response.json({ ok: false, error: "الوصفة غير موجودة" }, { status: 404 });
      const factor = grams / 100;
      calories = Math.round(recipe.calories * factor * 10) / 10;
      protein = Math.round(recipe.protein * factor * 10) / 10;
      carbs = Math.round(recipe.carbs * factor * 10) / 10;
      fats = Math.round(recipe.fats * factor * 10) / 10;
    } else {
      const [food] = await db.select().from(foods).where(eq(foods.name, existing.name)).limit(1);
      if (!food) return Response.json({ ok: false, error: "الصنف غير موجود" }, { status: 404 });
      const factor = grams / 100;
      calories = Math.round(food.kcal * factor * 10) / 10;
      protein = Math.round(food.protein * factor * 10) / 10;
      carbs = Math.round(food.carbs * factor * 10) / 10;
      fats = Math.round(food.fats * factor * 10) / 10;
    }

    await db
      .update(mealLogs)
      .set({
        grams: Math.round(grams * 10) / 10,
        calories,
        protein,
        carbs,
        fats,
        ...( ["فطار","غداء","عشاء","سناك"].includes(mealType) ? { mealType } : {} ),
      })
      .where(eq(mealLogs.id, logId));
    return Response.json({ ok: true, message: "تم تحديث الكمية والقيم الغذائية" });
  } catch (error) {
    console.error("PATCH /api/meal-log", error);
    return Response.json({ ok: false, error: "تعذّر تحديث الوجبة" }, { status: 500 });
  }
}

/** حذف وجبة من سجل اليوم — يُعيد السعرات للرصيد تلقائياً */
export async function DELETE(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const logId = Number(body.id);
    const intakeId = Number(body.intakeId);
    const phone = String(body.phone ?? "");
    if (!Number.isInteger(logId) || !Number.isInteger(intakeId)) {
      return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
    }
    const gate = await verifyUnlocked(intakeId, phone);
    if (!gate.ok) {
      return Response.json({ ok: false, error: gate.error }, { status: gate.status });
    }

    // التأكد أن السجل يخص هذا العميل
    const [existing] = await db
      .select({ id: mealLogs.id, name: mealLogs.name })
      .from(mealLogs)
      .where(and(eq(mealLogs.id, logId), eq(mealLogs.intakeId, intakeId)))
      .limit(1);
    if (!existing) {
      return Response.json({ ok: false, error: "السجل غير موجود" }, { status: 404 });
    }

    await db.delete(mealLogs).where(eq(mealLogs.id, logId));
    return Response.json({
      ok: true,
      message: `تم حذف «${existing.name}» — أُعيدت سعراتها لرصيدك اليومي`,
    });
  } catch (error) {
    console.error("DELETE /api/meal-log", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
