import cron from "node-cron";
import { db } from "./db";
import { signals } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { sendSignalToChannel, updateSignalResult } from "./telegram";

// الأصول المدعومة
const ASSETS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD",
  "EUR/GBP", "USD/CAD", "BTC/USD", "ETH/USD",
  "Gold", "Silver", "Oil"
];

const PLATFORMS = ["quotex", "pocket_option", "both"] as const;
const DURATIONS = [1, 2, 3, 5] as const;

// محاكاة تحليل السوق (في المشروع الحقيقي تستبدل هذا بـ API حقيقي)
function analyzeMarket(asset: string) {
  // هنا تضع منطق التحليل الحقيقي
  // مثال: RSI, MACD, Bollinger Bands, إلخ
  const direction = Math.random() > 0.5 ? "CALL" : "PUT";
  const confidence = Math.floor(Math.random() * 25) + 70; // 70-95%
  const duration = DURATIONS[Math.floor(Math.random() * DURATIONS.length)];
  const platform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];

  return { direction, confidence, duration, platform };
}

// إنشاء إشارة جديدة
export async function createSignal(asset?: string) {
  const selectedAsset = asset || ASSETS[Math.floor(Math.random() * ASSETS.length)];
  const analysis = analyzeMarket(selectedAsset);

  const now = new Date();
  const entryTime = new Date(now.getTime() + 2 * 60 * 1000); // بعد دقيقتين
  const expiryTime = new Date(entryTime.getTime() + analysis.duration * 60 * 1000);

  const signal = {
    id: nanoid(),
    asset: selectedAsset,
    platform: analysis.platform,
    direction: analysis.direction as "CALL" | "PUT",
    duration: analysis.duration,
    entryTime,
    expiryTime,
    confidence: analysis.confidence,
    status: "pending" as const,
    strategy: "Multi-Indicator Analysis",
    indicators: JSON.stringify(["RSI", "MACD", "Bollinger Bands"]),
  };

  await db.insert(signals).values(signal);

  // إرسال للتيليغرام
  await sendSignalToChannel(signal);

  console.log(`📊 إشارة جديدة: ${selectedAsset} ${signal.direction} - ثقة ${signal.confidence}%`);
  return signal;
}

// تحديث نتائج الإشارات المنتهية
async function updateExpiredSignals() {
  const allActive = await db.select().from(signals)
    .where(eq(signals.status, "active"));

  const now = new Date();
  for (const signal of allActive) {
    if (new Date(signal.expiryTime) <= now) {
      // محاكاة نتيجة (في الواقع تجلب من API المنصة)
      const isWin = Math.random() > 0.35; // 65% win rate تقريباً
      const profit = isWin ? (Math.random() * 30 + 70).toFixed(2) : "0";

      await db.update(signals)
        .set({
          status: isWin ? "win" : "loss",
          profit,
          updatedAt: now,
        })
        .where(eq(signals.id, signal.id));

      await updateSignalResult({ ...signal, status: isWin ? "win" : "loss", profit });
    }
  }
}

// تفعيل الإشارات التي حان وقتها
async function activatePendingSignals() {
  const pending = await db.select().from(signals)
    .where(eq(signals.status, "pending"));

  const now = new Date();
  for (const signal of pending) {
    if (new Date(signal.entryTime) <= now) {
      await db.update(signals)
        .set({ status: "active" })
        .where(eq(signals.id, signal.id));
    }
  }
}

// جدولة المهام التلقائية
export function startScheduler() {
  // إنشاء إشارة كل 15 دقيقة
  cron.schedule("*/15 * * * *", async () => {
    console.log("⏰ جدولة: إنشاء إشارة جديدة...");
    await createSignal();
  });

  // تفعيل الإشارات كل دقيقة
  cron.schedule("* * * * *", async () => {
    await activatePendingSignals();
    await updateExpiredSignals();
  });

  console.log("✅ Scheduler يعمل");
}
