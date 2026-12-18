import { db } from "@/db";
import { intakes } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => null)) as {
      intakeId?: number;
      liters?: number;
    } | null;
    const intakeId = Number(body?.intakeId);
    const liters = Number(body?.liters);
    if (
      !Number.isInteger(intakeId) ||
      intakeId <= 0 ||
      !Number.isFinite(liters) ||
      liters < 0.5 ||
      liters > 10
    ) {
      return Response.json({ ok: false, error: "يجب أن يكون هدف المياه بين 0.5 و10 لترات" }, { status: 400 });
    }

    const [row] = await db
      .update(intakes)
      .set({ waterGoalLiters: Math.round(liters * 100) / 100, waterGoalSet: true })
      .where(eq(intakes.id, intakeId))
      .returning();
    if (!row) {
      return Response.json({ ok: false, error: "ملف المتدرب غير موجود" }, { status: 404 });
    }
    return Response.json({ ok: true, data: { waterGoalLiters: row.waterGoalLiters } });
  } catch (error) {
    console.error("PATCH /api/coach/water-goal", error);
    return Response.json({ ok: false, error: "تعذّر حفظ هدف المياه" }, { status: 500 });
  }
}
