import TelegramBot from "node-telegram-bot-api";
import { db } from "./db";
import { signals, users } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";

let bot: TelegramBot | null = null;

function formatSignalMessage(signal: any): string {
  const emoji = signal.direction === "CALL" ? "🟢" : "🔴";
  const arrow = signal.direction === "CALL" ? "⬆️ CALL" : "⬇️ PUT";
  return `
${emoji} *إشارة جديدة - TradeFather Bot*

💱 *الأصل:* ${signal.asset}
📊 *الاتجاه:* ${arrow}
⏱ *المدة:* ${signal.duration} دقيقة
🎯 *الثقة:* ${signal.confidence}%
🏦 *المنصة:* ${signal.platform === "both" ? "Quotex & Pocket Option" : signal.platform}
⏰ *وقت الدخول:* ${new Date(signal.entryTime).toLocaleTimeString("ar")}

⚡️ _ادخل الصفقة فور استلام الإشارة_
  `.trim();
}

export function initTelegramBot(): TelegramBot | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || token.includes("your_telegram")) {
    console.warn("⚠️  Telegram token غير مضبوط. البوت معطل.");
    return null;
  }

  bot = new TelegramBot(token, { polling: true });
  console.log("✅ Telegram Bot يعمل");

  // /start
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    await bot!.sendMessage(chatId, `
🤖 *مرحباً في TradeFather Bot!*

منصة إشارات التداول الآلي لـ:
• Quotex
• Pocket Option

📊 *الأوامر:*
/signals - آخر الإشارات النشطة
/stats - إحصائيات اليوم
/help - المساعدة
    `, { parse_mode: "Markdown" });
  });

  // /signals
  bot.onText(/\/signals/, async (msg) => {
    const chatId = msg.chat.id;
    try {
      const latest = await db.select().from(signals)
        .orderBy(desc(signals.createdAt))
        .limit(5);

      if (latest.length === 0) {
        await bot!.sendMessage(chatId, "📭 لا توجد إشارات حالياً");
        return;
      }
      for (const s of latest) {
        await bot!.sendMessage(chatId, formatSignalMessage(s), { parse_mode: "Markdown" });
      }
    } catch {
      await bot!.sendMessage(chatId, "❌ خطأ في جلب الإشارات");
    }
  });

  // /stats
  bot.onText(/\/stats/, async (msg) => {
    const chatId = msg.chat.id;
    try {
      const all = await db.select().from(signals);
      const wins = all.filter(s => s.status === "win").length;
      const losses = all.filter(s => s.status === "loss").length;
      const total = wins + losses;
      const rate = total > 0 ? ((wins / total) * 100).toFixed(1) : "0";

      await bot!.sendMessage(chatId, `
📊 *إحصائيات TradeFather*

✅ إشارات رابحة: ${wins}
❌ إشارات خاسرة: ${losses}
📈 نسبة الفوز: ${rate}%
📋 إجمالي الإشارات: ${all.length}
      `, { parse_mode: "Markdown" });
    } catch {
      await bot!.sendMessage(chatId, "❌ خطأ في جلب الإحصائيات");
    }
  });

  bot.on("polling_error", (err) => {
    console.error("Telegram polling error:", err.message);
  });

  return bot;
}

// إرسال إشارة لقناة Telegram
export async function sendSignalToChannel(signal: any): Promise<void> {
  if (!bot) return;
  const channelId = process.env.TELEGRAM_CHANNEL_ID;
  if (!channelId) return;

  try {
    const msg = await bot.sendMessage(channelId, formatSignalMessage(signal), {
      parse_mode: "Markdown"
    });
    // حفظ message ID
    await db.update(signals)
      .set({ telegramMessageId: msg.message_id.toString() })
      .where(eq(signals.id, signal.id));
  } catch (err) {
    console.error("خطأ في إرسال الإشارة للتيليغرام:", err);
  }
}

// تحديث نتيجة الإشارة في التيليغرام
export async function updateSignalResult(signal: any): Promise<void> {
  if (!bot || !signal.telegramMessageId) return;
  const channelId = process.env.TELEGRAM_CHANNEL_ID;
  if (!channelId) return;

  const resultEmoji = signal.status === "win" ? "✅ ربح!" : "❌ خسارة";
  try {
    await bot.sendMessage(channelId, `
${resultEmoji}
💱 ${signal.asset} | ${signal.direction}
📊 النتيجة: ${signal.status === "win" ? `+${signal.profit}%` : `-${signal.profit}%`}
    `, { parse_mode: "Markdown" });
  } catch (err) {
    console.error("خطأ في تحديث نتيجة الإشارة:", err);
  }
}

export { bot };
