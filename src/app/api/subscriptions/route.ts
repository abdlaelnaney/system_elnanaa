import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { intakes } from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { readDataUrlField } from "@/lib/uploads";

export const runtime = "nodejs";

/**
 * نموذج التسجيل الكامل: بيانات + تقرير InBody + صور الجسم + وسيلة الدفع.
 * الصور تُضغط في المتصفح وتُرسل كـ Data URL وتُحفظ في قاعدة البيانات.
 */
export async function POST(req: Request) {
  try {
    await ensureSchema();
    const form = await req.formData();

    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const age = Number(form.get("age"));
    const weight = Number(form.get("weight"));
    const height = Number(form.get("height"));
    const gender = form.get("gender") === "female" ? "female" : "male";
    const goal = String(form.get("goal") ?? "").trim();
    const packageId = String(form.get("packageId") ?? "").trim();
    const paymentMethod = String(form.get("paymentMethod") ?? "").trim();
    const paymentReference = String(form.get("paymentReference") ?? "").trim();
    const notes = String(form.get("notes") ?? "").trim();
    const trainingType = String(form.get("trainingType") ?? "online").trim();
    const paidAmount = Number(form.get("paidAmount") ?? 0);
    const remainingAmount = Number(form.get("remainingAmount") ?? 0);
    const remainingDue = String(form.get("remainingDue") ?? "no") === "yes";
    const paymentReceipt = readDataUrlField(form.get("paymentReceipt"));
    const FLOOR_PRICES: Record<string, number> = { starter: 499, transform: 1350, elite: 2600 };

    if (name.length < 2) {
      return Response.json({ ok: false, error: "برجاء إدخال الاسم الكامل" }, { status: 400 });
    }
    if (phone.length < 8) {
      return Response.json({ ok: false, error: "برجاء إدخال رقم هاتف صحيح للتواصل" }, { status: 400 });
    }
    if (!Number.isFinite(age) || age < 5 || age > 100) {
      return Response.json({ ok: false, error: "برجاء إدخال سن صحيح" }, { status: 400 });
    }
    if (!Number.isFinite(weight) || weight < 20 || weight > 300) {
      return Response.json({ ok: false, error: "برجاء إدخال وزن صحيح" }, { status: 400 });
    }
    if (!Number.isFinite(height) || height < 90 || height > 230) {
      return Response.json({ ok: false, error: "برجاء إدخال طول صحيح" }, { status: 400 });
    }
    if (!["starter", "transform", "elite"].includes(packageId)) {
      return Response.json({ ok: false, error: "برجاء اختيار الباقة" }, { status: 400 });
    }
    if (trainingType !== "floor" && !["instapay", "vodafone"].includes(paymentMethod)) {
      return Response.json({ ok: false, error: "برجاء اختيار وسيلة الدفع" }, { status: 400 });
    }
    if (trainingType === "online" && !paymentReceipt) {
      return Response.json({ ok: false, error: "برجاء رفع صورة وصل التحويل للأونلاين" }, { status: 400 });
    }

    const inbodyFile = readDataUrlField(form.get("inbody"), true);
    const frontPhoto = readDataUrlField(form.get("frontPhoto"));
    const sidePhoto = readDataUrlField(form.get("sidePhoto"));
    const backPhoto = readDataUrlField(form.get("backPhoto"));
    if (trainingType === "floor" && (!inbodyFile || !frontPhoto || !sidePhoto || !backPhoto)) {
      return Response.json({ ok: false, error: "تسجيل Floor يتطلب صورة InBody و3 صور للجسم بوضوح" }, { status: 400 });
    }
    const packagePrice = FLOOR_PRICES[packageId] ?? 0;
    const floorPaid = trainingType === "floor" ? Math.min(packagePrice, Math.max(0, paidAmount)) : 0;
    const floorRemaining = trainingType === "floor" ? Math.max(0, packagePrice - floorPaid) : 0;

    await db.insert(subscriptions).values({
      name,
      phone,
      age: Math.round(age),
      weight,
      height,
      gender,
      goal: goal || "غير محدد",
      packageId,
      paymentMethod,
      paymentReference: paymentReference || null,
      inbodyFile,
      frontPhoto,
      sidePhoto,
      backPhoto,
      notes: notes || null,
      trainingType,
      paidAmount: floorPaid,
      remainingAmount: floorRemaining,
      remainingDue,
      paymentReceipt: trainingType === "online" ? paymentReceipt : null,
    });

    await db.insert(intakes).values({
      name,
      phone,
      age: Math.round(age),
      gender,
      height,
      weight,
      goal: goal === "gain" ? "bulk" : goal === "maintain" ? "performance" : "cut",
      trainingDays: 4,
      activityLevel: "moderate",
      neat: 30,
      injuries: null,
      dietPreferences: notes || null,
      bmr: 0,
      tdee: 0,
      targetCalories: 0,
      targetProtein: 0,
      targetCarbs: 0,
      targetFats: 0,
      status: "new",
      targetsConfirmed: false,
      trainingType,
      floorPackageId: trainingType === "floor" ? packageId : null,
      inbodyFile,
      frontPhoto,
      sidePhoto,
      backPhoto,
      paidAmount: floorPaid,
      remainingAmount: floorRemaining,
      remainingDue,
    });

    return Response.json({
      ok: true,
      message: "تم استلام طلب اشتراكك بنجاح، سيتواصل معك الكابتن عبد الله خلال 24 ساعة",
    });
  } catch (error) {
    console.error("POST /api/subscriptions", error);
    const message =
      error instanceof Error && (error.message.includes("ملف") || error.message.includes("حجم"))
        ? error.message
        : "حدث خطأ غير متوقع، برجاء المحاولة مرة أخرى";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
