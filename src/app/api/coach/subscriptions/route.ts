import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { and, desc, eq } from "drizzle-orm";
import { intakes } from "@/db/schema";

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
    return Response.json({ ok: true, data: rows });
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
