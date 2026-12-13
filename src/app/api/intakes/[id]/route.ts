import { db } from "@/db";
import { checkins, intakes } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/** للمدرب — ملف المتدرب الكامل: بيانات التسجيل + المتابعات */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  const { id } = await ctx.params;
  const intakeId = Number(id);
  if (!Number.isInteger(intakeId)) {
    return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
  }
  try {
    await ensureSchema();
    const [intake] = await db
      .select()
      .from(intakes)
      .where(eq(intakes.id, intakeId))
      .limit(1);
    if (!intake) {
      return Response.json({ ok: false, error: "المتدرب غير موجود" }, { status: 404 });
    }
    const followups = await db
      .select()
      .from(checkins)
      .where(eq(checkins.intakeId, intakeId));
    followups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return Response.json({ ok: true, data: { intake, checkins: followups } });
  } catch (error) {
    console.error("GET /api/intakes/[id]", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}

/** للمدرب — تحديث الحالة و/أو حفظ الأهداف (سعرات + ماكروز) وتفعيل الاشتراك */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  const { id } = await ctx.params;
  const intakeId = Number(id);
  if (!Number.isInteger(intakeId)) {
    return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    if (typeof body.status === "string") {
      if (!["new", "reviewing", "active", "paused"].includes(body.status)) {
        return Response.json({ ok: false, error: "حالة غير صالحة" }, { status: 400 });
      }
      patch.status = body.status;
    }

    // حفظ الأهداف (سعرات + ماكروز) — تُعامل كهدف مؤكد يفتح مكتبات العميل
    if (body.targetCalories !== undefined || body.targetProtein !== undefined) {
      const cal = Number(body.targetCalories);
      const pro = Number(body.targetProtein);
      const carb = Number(body.targetCarbs);
      const fat = Number(body.targetFats);
      if (![cal, pro, carb, fat].every((n) => Number.isFinite(n) && n >= 0 && n <= 8000)) {
        return Response.json(
          { ok: false, error: "برجاء إدخال سعرات وماكروز صحيحة (أرقام غير سالبة)" },
          { status: 400 },
        );
      }
      patch.targetCalories = Math.round(cal);
      patch.targetProtein = Math.round(pro);
      patch.targetCarbs = Math.round(carb);
      patch.targetFats = Math.round(fat);
      patch.targetsConfirmed = true;
    }
    if (body.targetsConfirmed !== undefined) {
      patch.targetsConfirmed = Boolean(body.targetsConfirmed);
    }

    if (Object.keys(patch).length === 0) {
      return Response.json({ ok: false, error: "لا توجد بيانات للتحديث" }, { status: 400 });
    }

    await db
      .update(intakes)
      .set(patch)
      .where(eq(intakes.id, intakeId));
    const activated = patch.status === "active";
    return Response.json({
      ok: true,
      message: activated && patch.targetsConfirmed
        ? "تم حفظ الأهداف وتفعيل اشتراك العميل — المكتبات مفتوحة له الآن"
        : patch.targetsConfirmed
          ? "تم حفظ الأهداف — تُفتح المكتبات فور تفعيل الاشتراك"
          : "تم تحديث الحالة",
    });
  } catch (error) {
    console.error("PATCH /api/intakes/[id]", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
