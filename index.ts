import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { testConnection } from "./db";
import { initTelegramBot } from "./telegram";
import { startScheduler } from "./signals";
import router from "./routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api", router);

// Health check
app.get("/health", (_, res) => res.json({ status: "ok", timestamp: new Date() }));

// Serve frontend in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../dist/client")));
  app.get("*", (_, res) => res.sendFile(path.join(__dirname, "../dist/client/index.html")));
}

async function main() {
  console.log("🚀 TradeFather Bot يبدأ...\n");

  // Database
  await testConnection();

  // Telegram
  initTelegramBot();

  // Scheduler
  startScheduler();

  // Start server
  app.listen(PORT, () => {
    console.log(`\n✅ الخادم يعمل على: http://localhost:${PORT}`);
    console.log(`📊 لوحة التحكم: http://localhost:5173`);
  });
}

main().catch(console.error);
