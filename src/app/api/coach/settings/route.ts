import { isCoachAuthorized, unauthorized } from "@/lib/coach-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** هل هناك كلمة سر مخصّصة محفوظة في قاعدة البيانات؟ */
export async function GET(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  return Response.json({ ok: true, data: { usingDefault: true } });
}

/** تغيير كلمة سر لوحة التحكم — يتطلب كلمة السر الحالية */
export async function PATCH(req: Request) {
  if (!(await isCoachAuthorized(req))) return unauthorized();
  return Response.json(
    { ok: false, error: "بيانات دخول المدرب معتمدة ولا يمكن تغييرها من الواجهة" },
    { status: 403 },
  );
}
