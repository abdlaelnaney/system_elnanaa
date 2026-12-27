import { NextResponse } from "next/server";
import { and, eq, gt, isNotNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
export const runtime = "nodejs";
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const testChatId = process.env.TELEGRAM_TEST_CHAT_ID;
if (testChatId) {
  await sendTelegramMessage(
    testChatId,
    "تذكير تجريبي: اشرب كوباية مية دلوقتي يا كابتن عبدالله"
  );
}
  const now = new Date();

  const rows = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        isNotNull(subscriptions.email),
        ne(subscriptions.email, ""),
        gt(subscriptions.waterReminderInterval, 0)
      )
    );

  let sentCount = 0;

  for (const sub of rows) {
    const intervalMinutes = Number(sub.waterReminderInterval || 0);
    if (!intervalMinutes || !sub.email) continue;

    const lastSent = sub.lastWaterReminderAt ? new Date(sub.lastWaterReminderAt) : null;
    const elapsedMinutes = lastSent
      ? (now.getTime() - lastSent.getTime()) / (1000 * 60)
      : intervalMinutes;

    if (elapsedMinutes < intervalMinutes) continue;


   const targetEmail = typeof sub.email === "string" ? sub.email.trim() : "";

if (!targetEmail) continue;

const sent = await sendWaterReminderEmail(targetEmail, intervalMinutes);
    
    if (!sent) continue;

    await db
      .update(subscriptions)
      .set({ lastWaterReminderAt: now })
      .where(eq(subscriptions.id, sub.id));

    sentCount += 1;
  }

  return NextResponse.json({ ok: true, sentCount });
}

async function sendWaterReminderEmail(email: string, intervalMinutes: number): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.REMINDER_FROM_EMAIL || "onboarding@resend.dev";

  if (!apiKey) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "تذكير شرب المياه 💧",
      html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.7;"><p>ده تذكيرك الدوري لشرب المياه (كل ${intervalMinutes} دقيقة).</p></div>`,
    }),
  });
  return res.ok;
}
async function sendTelegramMessage(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("Missing TELEGRAM_BOT_TOKEN");
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
    }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Telegram sendMessage failed: ${errorBody}`);
  }
}

