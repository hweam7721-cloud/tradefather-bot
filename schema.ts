import { mysqlTable, varchar, int, decimal, timestamp, boolean, text, mysqlEnum } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// ==================== USERS ====================
export const users = mysqlTable("users", {
  id: varchar("id", { length: 21 }).primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  telegramId: varchar("telegram_id", { length: 50 }),
  role: mysqlEnum("role", ["admin", "vip", "user"]).default("user").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0.00"),
  totalProfit: decimal("total_profit", { precision: 10, scale: 2 }).default("0.00"),
  winRate: decimal("win_rate", { precision: 5, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

// ==================== SIGNALS ====================
export const signals = mysqlTable("signals", {
  id: varchar("id", { length: 21 }).primaryKey(),
  asset: varchar("asset", { length: 20 }).notNull(), // EUR/USD, BTC/USD, etc.
  platform: mysqlEnum("platform", ["quotex", "pocket_option", "both"]).notNull(),
  direction: mysqlEnum("direction", ["CALL", "PUT"]).notNull(),
  duration: int("duration").notNull(), // minutes
  entryTime: timestamp("entry_time").notNull(),
  expiryTime: timestamp("expiry_time").notNull(),
  entryPrice: decimal("entry_price", { precision: 10, scale: 5 }),
  exitPrice: decimal("exit_price", { precision: 10, scale: 5 }),
  confidence: int("confidence").notNull(), // 0-100
  status: mysqlEnum("status", ["pending", "active", "win", "loss", "cancelled"]).default("pending").notNull(),
  profit: decimal("profit", { precision: 5, scale: 2 }), // percentage
  strategy: varchar("strategy", { length: 100 }),
  indicators: text("indicators"), // JSON string of indicators used
  telegramMessageId: varchar("telegram_message_id", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

// ==================== TRADES ====================
export const trades = mysqlTable("trades", {
  id: varchar("id", { length: 21 }).primaryKey(),
  userId: varchar("user_id", { length: 21 }).notNull().references(() => users.id),
  signalId: varchar("signal_id", { length: 21 }).references(() => signals.id),
  asset: varchar("asset", { length: 20 }).notNull(),
  platform: varchar("platform", { length: 50 }).notNull(),
  direction: mysqlEnum("direction", ["CALL", "PUT"]).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  duration: int("duration").notNull(),
  entryPrice: decimal("entry_price", { precision: 10, scale: 5 }),
  exitPrice: decimal("exit_price", { precision: 10, scale: 5 }),
  result: mysqlEnum("result", ["win", "loss", "tie"]),
  profit: decimal("profit", { precision: 10, scale: 2 }),
  status: mysqlEnum("status", ["open", "closed"]).default("open").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  closedAt: timestamp("closed_at"),
});

// ==================== SUBSCRIPTIONS ====================
export const subscriptions = mysqlTable("subscriptions", {
  id: varchar("id", { length: 21 }).primaryKey(),
  userId: varchar("user_id", { length: 21 }).notNull().references(() => users.id),
  plan: mysqlEnum("plan", ["free", "basic", "vip", "premium"]).notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==================== STATISTICS ====================
export const statistics = mysqlTable("statistics", {
  id: varchar("id", { length: 21 }).primaryKey(),
  date: timestamp("date").notNull(),
  totalSignals: int("total_signals").default(0),
  winSignals: int("win_signals").default(0),
  lossSignals: int("loss_signals").default(0),
  winRate: decimal("win_rate", { precision: 5, scale: 2 }).default("0.00"),
  totalProfit: decimal("total_profit", { precision: 10, scale: 2 }).default("0.00"),
  activeUsers: int("active_users").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==================== NOTIFICATIONS ====================
export const notifications = mysqlTable("notifications", {
  id: varchar("id", { length: 21 }).primaryKey(),
  userId: varchar("user_id", { length: 21 }).references(() => users.id),
  type: mysqlEnum("type", ["signal", "result", "system", "promo"]).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==================== RELATIONS ====================
export const usersRelations = relations(users, ({ many }) => ({
  trades: many(trades),
  subscriptions: many(subscriptions),
  notifications: many(notifications),
}));

export const signalsRelations = relations(signals, ({ many }) => ({
  trades: many(trades),
}));

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  signal: one(signals, { fields: [trades.signalId], references: [signals.id] }),
}));
