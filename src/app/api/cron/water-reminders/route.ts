import { NextResponse } from "next/server";
import { gt } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";

export const runtime = "nodejs";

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

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(subscriptions)
    .where(gt(subscriptions.waterReminderInterval, 0));

  let sent = 0;
  const errors: string[] = [];

  for (const row of rows) {
    const chatId = (row as { telegramChatId?: string | null }).telegramChatId;
    if (!chatId) continue;

    try {
      await sendTelegramMessage(
        chatId,
        "تذكير سريع: اشرب كوباية مية دلوقتي يا بطل عشان تفضل محافظ على تركيزك وأدائك في التمرين."
      );
      sent += 1;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Unknown error");
    }
  }

  return NextResponse.json({ ok: true, sent, errors });
}