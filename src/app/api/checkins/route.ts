import { db } from "@/db";
import { checkins, intakes } from "@/db/schema";
import { parseBodyMeasurements } from "@/lib/body-measurements";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** عام — العميل يرسل متابعته الأسبوعية بعد اكتمال التسجيل */
export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const intakeId = Number(body.intakeId);
    const weight = Number(body.weight);
    const compliance = Number(body.compliance);
    const notes = String(body.notes ?? "").trim();
    const questions = String(body.questions ?? "").trim();
    const parsedMeasurements = parseBodyMeasurements(body, "male", false);

    if (!Number.isInteger(intakeId) || intakeId <= 0) {
      return Response.json({ ok: false, error: "معرّف المتدرب غير صالح" }, { status: 400 });
    }
    if (!Number.isFinite(weight) || weight < 20 || weight > 300) {
      return Response.json({ ok: false, error: "برجاء إدخال وزن صحيح" }, { status: 400 });
    }
    if (!Number.isFinite(compliance) || compliance < 0 || compliance > 100) {
      return Response.json({ ok: false, error: "نسبة الالتزام بين 0 و 100" }, { status: 400 });
    }
    if (!parsedMeasurements.ok) {
      return Response.json({ ok: false, error: "برجاء إدخال مقاسات صحيحة بالسنتيمتر" }, { status: 400 });
    }

    const [intake] = await db
      .select({ id: intakes.id })
      .from(intakes)
      .where(eq(intakes.id, intakeId))
      .limit(1);
    if (!intake) {
      return Response.json({ ok: false, error: "المتدرب غير موجود" }, { status: 404 });
    }

    const [row] = await db
      .insert(checkins)
      .values({
        intakeId,
        weight,
        compliance: Math.round(compliance),
        notes: notes || null,
        questions: questions || null,
        ...parsedMeasurements.data,
      })
      .returning();

    return Response.json({
      ok: true,
      data: { id: row.id },
      message: "تم إرسال متابعتك — سيتابعها الكابتن ويصلك رده قريباً",
    });
  } catch (error) {
    console.error("POST /api/checkins", error);
    return Response.json({ ok: false, error: "حدث خطأ غير متوقع" }, { status: 500 });
  }
}

/** للمدرب — كل المتابعات للعرض في اللوحة */
export async function GET(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  try {
    await ensureSchema();
    const rows = await db
      .select({
        checkin: checkins,
        name: intakes.name,
        status: intakes.status,
      })
      .from(checkins)
      .innerJoin(intakes, eq(checkins.intakeId, intakes.id))
      .orderBy(desc(checkins.createdAt))
      .limit(200);
    return Response.json({ ok: true, data: rows });
  } catch (error) {
    console.error("GET /api/checkins", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
