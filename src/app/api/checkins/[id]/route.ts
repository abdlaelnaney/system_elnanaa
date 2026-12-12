import { db } from "@/db";
import { checkins } from "@/db/schema";
import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/** للمدرب — الرد على متابعة المتدرب */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  const { id } = await ctx.params;
  const checkinId = Number(id);
  if (!Number.isInteger(checkinId)) {
    return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
  }
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as { coachReply?: string };
    const reply = String(body.coachReply ?? "").trim();
    if (reply.length < 2) {
      return Response.json({ ok: false, error: "برجاء كتابة الرد" }, { status: 400 });
    }
    await db
      .update(checkins)
      .set({ coachReply: reply })
      .where(eq(checkins.id, checkinId));
    return Response.json({ ok: true, message: "تم إرسال الرد للمتدرب" });
  } catch (error) {
    console.error("PATCH /api/checkins/[id]", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}

/** للمدرب — حذف متابعة */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  const { id } = await ctx.params;
  const checkinId = Number(id);
  if (!Number.isInteger(checkinId)) {
    return Response.json({ ok: false, error: "معرّف غير صالح" }, { status: 400 });
  }
  try {
    await db.delete(checkins).where(eq(checkins.id, checkinId));
    return Response.json({ ok: true, message: "تم حذف المتابعة" });
  } catch (error) {
    console.error("DELETE /api/checkins/[id]", error);
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
