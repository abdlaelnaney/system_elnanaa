import { NextResponse } from "next/server";
import { and, isNotNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";

export const runtime = "nodejs";

async function sendTelegramMessage(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Telegram sendMessage failed: ${errorBody}`);
  }
}

function buildCaptainMessage(name?: string | null) {
  const displayName = name?.trim() || "يا بطل";
  return [
    `مساء الخير ${displayName}، معاك كابتن عبدالله.`,
    "قفلنا يومنا على خير — قولي بصراحة: التزمت قد إيه النهاردة بالتمرين والبروتين والمية من 10؟",
    "ولو في وجبة أو تمرينة وقّعت منك، ده مش فشل؛ المهم ترجع في الوجبة أو التمرينة الجاية وتكمل.",
  ].join("\n\n");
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
    .where(and(isNotNull(subscriptions.email), ne(subscriptions.email, "")));

  let sent = 0;
  const errors: string[] = [];

  for (const row of rows) {
    const chatId = (row as { telegramChatId?: string | null }).telegramChatId;
    if (!chatId) continue;

    const name =
      (row as { clientName?: string | null; name?: string | null }).clientName ??
      (row as { name?: string | null }).name;

    try {
      await sendTelegramMessage(chatId, buildCaptainMessage(name));
      sent += 1;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Unknown error");
    }
  }

  return NextResponse.json({ ok: true, sent, errors });
}
