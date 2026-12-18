import { db } from "@/db";
import { intakes, workoutPlans, workoutProgress } from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { and, desc, eq, isNull } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizedPhone(value: string) {
  return value.replace(/\s+/g, "");
}

export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const intakeId = Number(body?.intakeId);
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const dayTitle = typeof body?.dayTitle === "string" ? body.dayTitle.trim() : "";
    const exerciseName = typeof body?.exerciseName === "string" ? body.exerciseName.trim() : "";
    const weightKg = Number(body?.weightKg);
    const sets = Number(body?.sets);
    const reps = Number(body?.reps);
    const restSeconds = Number(body?.restSeconds);
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

    if (
      !Number.isInteger(intakeId) ||
      intakeId <= 0 ||
      phone.length < 8 ||
      dayTitle.length < 1 ||
      dayTitle.length > 100 ||
      exerciseName.length < 2 ||
      exerciseName.length > 100 ||
      !Number.isFinite(weightKg) ||
      weightKg < 0 ||
      weightKg > 1000 ||
      !Number.isInteger(sets) ||
      sets < 1 ||
      sets > 30 ||
      !Number.isInteger(reps) ||
      reps < 1 ||
      reps > 200 ||
      !Number.isInteger(restSeconds) ||
      restSeconds < 0 ||
      restSeconds > 3600 ||
      notes.length > 500
    ) {
      return Response.json({ ok: false, error: "بيانات جلسة التمرين غير صالحة" }, { status: 400 });
    }

    const [intake] = await db.select().from(intakes).where(eq(intakes.id, intakeId)).limit(1);
    if (!intake || normalizedPhone(intake.phone) !== normalizedPhone(phone)) {
      return Response.json({ ok: false, error: "رقم المتدرب أو الهاتف غير صحيح" }, { status: 404 });
    }

    let [plan] = await db
      .select({ id: workoutPlans.id })
      .from(workoutPlans)
      .where(eq(workoutPlans.intakeId, intake.id))
      .orderBy(desc(workoutPlans.createdAt))
      .limit(1);
    if (!plan) {
      [plan] = await db
        .select({ id: workoutPlans.id })
        .from(workoutPlans)
        .where(and(isNull(workoutPlans.intakeId), eq(workoutPlans.clientName, intake.name)))
        .orderBy(desc(workoutPlans.createdAt))
        .limit(1);
    }
    if (!plan) {
      return Response.json(
        { ok: false, error: "لا يوجد برنامج تدريبي معتمد لحسابك بعد" },
        { status: 409 },
      );
    }

    const [row] = await db
      .insert(workoutProgress)
      .values({
        intakeId: intake.id,
        dayTitle,
        exerciseName,
        weightKg,
        sets,
        reps,
        restSeconds,
        notes: notes || null,
      })
      .returning();

    return Response.json({ ok: true, data: row }, { status: 201 });
  } catch (error) {
    console.error("POST /api/workout-progress", error);
    return Response.json({ ok: false, error: "تعذّر حفظ جلسة التمرين" }, { status: 500 });
  }
}
