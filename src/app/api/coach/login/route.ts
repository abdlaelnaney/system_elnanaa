import { getCoachEmail, getCoachPin } from "@/lib/coach-auth";
import { ensureSchema } from "@/lib/ensure-schema";

export const runtime = "nodejs";

export async function POST(req: Request) {
  await ensureSchema();
  try {
    const body = (await req.json().catch(() => null)) as { email?: string; pin?: string } | null;
    const email = String(body?.email ?? "").trim().toLowerCase();
    const pin = String(body?.pin ?? "").trim();
    if (!email) {
      return Response.json({ ok: false, error: "أدخل البريد الإلكتروني للمدرب" }, { status: 400 });
    }
    if (!pin) {
      return Response.json({ ok: false, error: "أدخل كلمة المرور" }, { status: 400 });
    }
    const actualEmail = await getCoachEmail();
    const actual = await getCoachPin();
    if (email !== actualEmail) {
      return Response.json({ ok: false, error: "البريد الإلكتروني غير صحيح" }, { status: 401 });
    }
    if (pin !== actual) {
      return Response.json({ ok: false, error: "كلمة المرور غير صحيحة" }, { status: 401 });
    }
    const response = Response.json({ ok: true });
    const secure =
      process.env.NODE_ENV === "production" ? "; Secure" : "";
    response.headers.set(
      "Set-Cookie",
      `elnanaa_coach_session=${encodeURIComponent(pin)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`,
    );
    return response;
  } catch {
    return Response.json({ ok: false, error: "خطأ في الخادم" }, { status: 500 });
  }
}
