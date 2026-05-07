import express from "express";
import { db } from "./db";
import { users, signals, trades, subscriptions, statistics } from "../drizzle/schema";
import { eq, desc, and, gte } from "drizzle-orm";
import { authMiddleware, adminOnly, signToken } from "./auth";
import { createSignal } from "./signals";
import { nanoid } from "nanoid";
import bcrypt from "bcryptjs";
import { z } from "zod";

const router = express.Router();

// ==================== AUTH ====================

router.post("/auth/register", async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(6),
    });
    const body = schema.parse(req.body);

    const existing = await db.select().from(users).where(eq(users.email, body.email));
    if (existing.length > 0) return res.status(400).json({ error: "البريد مستخدم بالفعل" });

    const hashed = await bcrypt.hash(body.password, 10);
    const user = { id: nanoid(), ...body, password: hashed, role: "user" as const };
    await db.insert(users).values(user);

    const token = await signToken(user.id, user.role);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user) return res.status(401).json({ error: "بيانات خاطئة" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "بيانات خاطئة" });

    const token = await signToken(user.id, user.role);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/auth/me", authMiddleware, async (req, res) => {
  const user = (req as any).user;
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, balance: user.balance, winRate: user.winRate });
});

// ==================== SIGNALS ====================

router.get("/signals", authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const all = await db.select().from(signals).orderBy(desc(signals.createdAt)).limit(limit);
    res.json(all);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/signals/active", authMiddleware, async (req, res) => {
  try {
    const active = await db.select().from(signals)
      .where(eq(signals.status, "active"))
      .orderBy(desc(signals.createdAt));
    res.json(active);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/signals", authMiddleware, adminOnly, async (req, res) => {
  try {
    const signal = await createSignal(req.body.asset);
    res.json(signal);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== STATS ====================

router.get("/stats", authMiddleware, async (req, res) => {
  try {
    const allSignals = await db.select().from(signals);
    const wins = allSignals.filter(s => s.status === "win").length;
    const losses = allSignals.filter(s => s.status === "loss").length;
    const total = wins + losses;

    // Today
    const today = new Date(); today.setHours(0,0,0,0);
    const todaySignals = allSignals.filter(s => new Date(s.createdAt) >= today);
    const todayWins = todaySignals.filter(s => s.status === "win").length;

    const totalUsers = await db.select().from(users);

    res.json({
      totalSignals: allSignals.length,
      wins, losses,
      winRate: total > 0 ? ((wins / total) * 100).toFixed(1) : "0",
      totalUsers: totalUsers.length,
      todaySignals: todaySignals.length,
      todayWins,
      todayWinRate: todaySignals.length > 0
        ? ((todayWins / todaySignals.filter(s => ["win","loss"].includes(s.status)).length) * 100).toFixed(1)
        : "0",
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== TRADES ====================

router.get("/trades", authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const myTrades = await db.select().from(trades)
      .where(eq(trades.userId, user.id))
      .orderBy(desc(trades.createdAt))
      .limit(50);
    res.json(myTrades);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/trades", authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const schema = z.object({
      asset: z.string(),
      platform: z.string(),
      direction: z.enum(["CALL", "PUT"]),
      amount: z.number().positive(),
      duration: z.number().positive(),
      signalId: z.string().optional(),
    });
    const body = schema.parse(req.body);
    const trade = { id: nanoid(), userId: user.id, ...body, status: "open" as const };
    await db.insert(trades).values(trade);
    res.json(trade);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== USERS (Admin) ====================

router.get("/admin/users", authMiddleware, adminOnly, async (req, res) => {
  try {
    const all = await db.select().from(users).orderBy(desc(users.createdAt));
    res.json(all.map(u => ({ ...u, password: undefined })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
