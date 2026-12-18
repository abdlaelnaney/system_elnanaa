import { db } from "@/db";
import { intakes, subscriptions, workoutProgress } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { and, desc, eq, inArray } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    await ensureSchema();
    const rows = await db
      .select()
      .from(subscriptions)
      .orderBy(desc(subscriptions.createdAt))
      .limit(200);
    const phones = Array.from(new Set(rows.map((row) => row.phone)));
    const clientIntakes = phones.length > 0
      ? await db
          .select({
            id: intakes.id,
            name: intakes.name,
            phone: intakes.phone,
            waterGoalLiters: intakes.waterGoalLiters,
            createdAt: intakes.createdAt,
          })
          .from(intakes)
          .where(inArray(intakes.phone, phones))
          .orderBy(desc(intakes.createdAt))
          .limit(500)
      : [];
    const intakeByClient = new Map<string, (typeof clientIntakes)[number]>();
    for (const intake of clientIntakes) {
      const key = `${intake.name}\u0000${intake.phone}`;
      if (!intakeByClient.has(key)) intakeByClient.set(key, intake);
    }
    const intakeIds = Array.from(new Set(Array.from(intakeByClient.values(), (intake) => intake.id)));
    const progressRows = intakeIds.length > 0
      ? await db
          .select({
            id: workoutProgress.id,
            intakeId: workoutProgress.intakeId,
            dayTitle: workoutProgress.dayTitle,
            exerciseName: workoutProgress.exerciseName,
            weightKg: workoutProgress.weightKg,
            sets: workoutProgress.sets,
            reps: workoutProgress.reps,
            restSeconds: workoutProgress.restSeconds,
            notes: workoutProgress.notes,
            createdAt: workoutProgress.createdAt,
          })
          .from(workoutProgress)
          .where(inArray(workoutProgress.intakeId, intakeIds))
          .orderBy(desc(workoutProgress.createdAt))
          .limit(2000)
      : [];
    const recentByIntake = new Map<number, typeof progressRows>();
    for (const progress of progressRows) {
      const recent = recentByIntake.get(progress.intakeId) ?? [];
      if (recent.length < 5) recent.push(progress);
      recentByIntake.set(progress.intakeId, recent);
    }
    const data = rows.map((row) => {
      const intake = intakeByClient.get(`${row.name}\u0000${row.phone}`);
      return {
        ...row,
        intakeId: intake?.id ?? null,
        waterGoalLiters: intake?.waterGoalLiters ?? 2.5,
        workoutProgress: intake ? recentByIntake.get(intake.id) ?? [] : [],
      };
    });
    return Response.json({ ok: true, data });
  } catch (error) {
    console.error("GET /api/coach/subscriptions", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}

/** تغيير حالة الاشتراك: pending | active | done */
export async function PATCH(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    const body = (await req.json().catch(() => null)) as {
      id?: number;
      status?: string;
    } | null;
    const status = body?.status;
    if (!body?.id || !status || !["pending", "active", "done"].includes(status)) {
      return Response.json({ ok: false, error: "بيانات غير صالحة" }, { status: 400 });
    }
    const [subscription] = await db
      .select({ name: subscriptions.name, phone: subscriptions.phone })
      .from(subscriptions)
      .where(eq(subscriptions.id, body.id))
      .limit(1);
    if (!subscription) {
      return Response.json({ ok: false, error: "طلب الاشتراك غير موجود" }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(subscriptions)
        .set({ status })
        .where(eq(subscriptions.id, body.id!));
      const [intake] = await tx
        .select({ id: intakes.id })
        .from(intakes)
        .where(and(eq(intakes.name, subscription.name), eq(intakes.phone, subscription.phone)))
        .orderBy(desc(intakes.createdAt))
        .limit(1);
      if (intake) {
        await tx
          .update(intakes)
          .set({ status: status === "active" ? "active" : status === "done" ? "paused" : "reviewing" })
          .where(eq(intakes.id, intake.id));
      }
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/coach/subscriptions", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
