import { db } from "@/db";
import { dietPlans, intakes } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import type { Meal } from "@/lib/plans";
import { desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validItems(items: unknown): items is Meal["items"] {
  if (!Array.isArray(items)) return false;
  return items.every((item: unknown) => {
    if (!item || typeof item !== "object") return false;
    const it = item as Partial<Meal["items"][number]>;
    return (
      typeof it.name === "string" &&
      typeof it.grams === "number" &&
      Number.isFinite(it.grams) &&
      it.grams > 0
    );
  });
}

/** وجبات صالحة — تدعم خيارات بديلة: items مباشرة أو options[{items}] */
function validMeals(meals: unknown): meals is Meal[] {
  if (!Array.isArray(meals) || meals.length === 0) return false;
  return meals.every((meal: unknown) => {
    if (!meal || typeof meal !== "object") return false;
    const m = meal as Partial<Meal>;
    if (typeof m.name !== "string") return false;
    // صيغة الخيارات البديلة
    if (Array.isArray(m.options) && m.options.length > 0) {
      return m.options.every(
        (opt) =>
          opt && typeof opt === "object" && typeof opt.name === "string" && validItems(opt.items),
      );
    }
    // الصيغة المباشرة (توافق قديم)
    if (!Array.isArray(m.items)) return false;
    return validItems(m.items);
  });
}

export async function GET(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  await ensureSchema();
  try {
    const rows = await db
      .select()
      .from(dietPlans)
      .orderBy(desc(dietPlans.createdAt))
      .limit(100);
    return Response.json({ ok: true, data: rows });
  } catch (error) {
    console.error("GET /api/diet-plans", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const clientName = String(body.clientName ?? "").trim();
    const targetCalories = Number(body.targetCalories);
    const targetProtein = Number(body.targetProtein);
    const targetCarbs = Number(body.targetCarbs);
    const targetFats = Number(body.targetFats);
    const calculationId = Number(body.calculationId);
    const intakeId = Number(body.intakeId);
    const status = body.status === "confirmed" ? "confirmed" : "draft";
    const notes = String(body.notes ?? "").trim();

    if (clientName.length < 2) {
      return Response.json({ ok: false, error: "اسم العميل مطلوب" }, { status: 400 });
    }
    if (!Number.isFinite(targetCalories) || targetCalories < 500 || targetCalories > 8000) {
      return Response.json({ ok: false, error: "السعرات المستهدفة غير صالحة" }, { status: 400 });
    }
    if (![targetProtein, targetCarbs, targetFats].every((value) =>
      Number.isFinite(value) && value >= 0 && value <= 8000
    )) {
      return Response.json({ ok: false, error: "قيم الماكروز المستهدفة غير صالحة" }, { status: 400 });
    }
    if (!validMeals(body.meals)) {
      return Response.json({ ok: false, error: "برجاء إضافة وجبة واحدة على الأقل" }, { status: 400 });
    }
    const linkedIntakeId = Number.isInteger(intakeId) && intakeId > 0 ? intakeId : null;
    if (status === "confirmed" && linkedIntakeId !== null) {
      const [intake] = await db
        .select({ id: intakes.id })
        .from(intakes)
        .where(eq(intakes.id, linkedIntakeId))
        .limit(1);
      if (!intake) {
        return Response.json({ ok: false, error: "ملف المتدرب المرتبط غير موجود" }, { status: 404 });
      }
    }

    const [row] = await db.transaction(async (tx) => {
      const [plan] = await tx
        .insert(dietPlans)
        .values({
          clientName,
          calculationId: Number.isInteger(calculationId) ? calculationId : null,
          intakeId: linkedIntakeId,
          targetCalories: Math.round(targetCalories),
          targetProtein: Math.round(targetProtein),
          targetCarbs: Math.round(targetCarbs),
          targetFats: Math.round(targetFats),
          meals: body.meals as Meal[],
          status,
          notes: notes || null,
        })
        .returning();

      if (status === "confirmed" && linkedIntakeId !== null) {
        await tx
          .update(intakes)
          .set({
            targetCalories: Math.round(targetCalories),
            targetProtein: Math.round(targetProtein),
            targetCarbs: Math.round(targetCarbs),
            targetFats: Math.round(targetFats),
            targetsConfirmed: true,
          })
          .where(eq(intakes.id, linkedIntakeId));
      }
      return [plan];
    });

    return Response.json({ ok: true, data: row });
  } catch (error) {
    console.error("POST /api/diet-plans", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
