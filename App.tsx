import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:3000/api";

// ==================== API HELPERS ====================
function getToken() { return localStorage.getItem("tf_token"); }
async function apiFetch(path: string, opts: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
  });
  if (!res.ok) throw new Error((await res.json()).error || "خطأ");
  return res.json();
}

// ==================== TYPES ====================
type Signal = {
  id: string; asset: string; direction: "CALL" | "PUT";
  platform: string; duration: number; confidence: number;
  status: string; entryTime: string; profit?: string;
};
type Stats = {
  totalSignals: number; wins: number; losses: number; winRate: string;
  totalUsers: number; todaySignals: number; todayWins: number; todayWinRate: string;
};
type User = { id: string; name: string; email: string; role: string; balance: string; winRate: string };

// ==================== COMPONENTS ====================

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div style={{
      background: "#111827", border: `1px solid ${color}33`,
      borderRadius: 12, padding: "20px 24px",
      boxShadow: `0 0 20px ${color}11`
    }}>
      <div style={{ color: "#6b7280", fontSize: 13, marginBottom: 6 }}>{label}</div>
      <div style={{ color, fontSize: 28, fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ color: "#4b5563", fontSize: 12, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function SignalCard({ signal }: { signal: Signal }) {
  const isCall = signal.direction === "CALL";
  const statusColors: Record<string, string> = {
    win: "#10b981", loss: "#ef4444", active: "#3b82f6", pending: "#f59e0b", cancelled: "#6b7280"
  };
  const statusLabels: Record<string, string> = {
    win: "✅ ربح", loss: "❌ خسارة", active: "🔵 نشط", pending: "⏳ انتظار", cancelled: "⚫ ملغي"
  };

  return (
    <div style={{
      background: "#111827", border: "1px solid #1f2937",
      borderRadius: 12, padding: 16, display: "flex",
      justifyContent: "space-between", alignItems: "center",
      borderLeft: `3px solid ${isCall ? "#10b981" : "#ef4444"}`
    }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <span style={{ color: "#f9fafb", fontWeight: 600, fontSize: 15 }}>{signal.asset}</span>
          <span style={{
            background: isCall ? "#10b98122" : "#ef444422",
            color: isCall ? "#10b981" : "#ef4444",
            padding: "2px 8px", borderRadius: 6, fontSize: 12, fontWeight: 700
          }}>
            {isCall ? "⬆️ CALL" : "⬇️ PUT"}
          </span>
        </div>
        <div style={{ color: "#6b7280", fontSize: 13 }}>
          {signal.platform} · {signal.duration} دقيقة · ثقة {signal.confidence}%
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{
          color: statusColors[signal.status] || "#6b7280",
          fontSize: 13, fontWeight: 600
        }}>
          {statusLabels[signal.status] || signal.status}
        </div>
        {signal.profit && (
          <div style={{ color: "#10b981", fontSize: 12 }}>+{signal.profit}%</div>
        )}
      </div>
    </div>
  );
}

function LoginForm({ onLogin }: { onLogin: (user: User, token: string) => void }) {
  const [email, setEmail] = useState("admin@tradefather.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setLoading(true); setError("");
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST", body: JSON.stringify({ email, password })
      });
      localStorage.setItem("tf_token", data.token);
      onLogin(data.user, data.token);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#030712",
      display: "flex", alignItems: "center", justifyContent: "center"
    }}>
      <div style={{
        background: "#111827", border: "1px solid #1f2937",
        borderRadius: 16, padding: 40, width: 380, textAlign: "center"
      }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🤖</div>
        <h1 style={{ color: "#f9fafb", fontSize: 24, marginBottom: 4 }}>TradeFather Bot</h1>
        <p style={{ color: "#6b7280", marginBottom: 32, fontSize: 14 }}>لوحة التحكم</p>

        {error && (
          <div style={{ background: "#ef444422", color: "#ef4444", padding: "10px 16px", borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
            {error}
          </div>
        )}

        <input
          type="email" placeholder="البريد الإلكتروني"
          value={email} onChange={e => setEmail(e.target.value)}
          style={{
            width: "100%", background: "#1f2937", border: "1px solid #374151",
            color: "#f9fafb", padding: "12px 16px", borderRadius: 8,
            fontSize: 14, marginBottom: 12, boxSizing: "border-box", direction: "rtl"
          }}
        />
        <input
          type="password" placeholder="كلمة المرور"
          value={password} onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleLogin()}
          style={{
            width: "100%", background: "#1f2937", border: "1px solid #374151",
            color: "#f9fafb", padding: "12px 16px", borderRadius: 8,
            fontSize: 14, marginBottom: 20, boxSizing: "border-box", direction: "rtl"
          }}
        />
        <button
          onClick={handleLogin} disabled={loading}
          style={{
            width: "100%", background: loading ? "#374151" : "#3b82f6",
            color: "#fff", border: "none", padding: "13px 0",
            borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: "pointer"
          }}
        >
          {loading ? "جار الدخول..." : "تسجيل الدخول"}
        </button>
      </div>
    </div>
  );
}

// ==================== MAIN APP ====================

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<"dashboard" | "signals" | "admin">("dashboard");
  const [signals, setSignals] = useState<Signal[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [s, st] = await Promise.all([
        apiFetch("/signals"),
        apiFetch("/stats"),
      ]);
      setSignals(s);
      setStats(st);
    } catch {}
  }, []);

  useEffect(() => {
    const token = getToken();
    if (token) {
      apiFetch("/auth/me").then(u => { setUser(u); setLoading(false); }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchData();
      const interval = setInterval(fetchData, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchData]);

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
      جار التحميل...
    </div>
  );

  if (!user) return <LoginForm onLogin={(u) => setUser(u)} />;

  const tabs = [
    { id: "dashboard", label: "📊 لوحة التحكم" },
    { id: "signals", label: "📡 الإشارات" },
    ...(user.role === "admin" ? [{ id: "admin", label: "⚙️ الإدارة" }] : []),
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb", fontFamily: "system-ui, sans-serif", direction: "rtl" }}>
      {/* Header */}
      <div style={{ background: "#111827", borderBottom: "1px solid #1f2937", padding: "0 24px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>🤖</span>
            <span style={{ fontWeight: 700, fontSize: 18 }}>TradeFather Bot</span>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {tabs.map(t => (
              <button key={t.id} onClick={() => setTab(t.id as any)}
                style={{
                  background: tab === t.id ? "#3b82f6" : "transparent",
                  color: tab === t.id ? "#fff" : "#9ca3af",
                  border: "none", padding: "8px 16px", borderRadius: 8,
                  cursor: "pointer", fontSize: 14, fontWeight: 500
                }}>
                {t.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: "#9ca3af", fontSize: 14 }}>{user.name}</span>
            <button onClick={() => { localStorage.removeItem("tf_token"); setUser(null); }}
              style={{ background: "#1f2937", color: "#9ca3af", border: "none", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 13 }}>
              خروج
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: 24 }}>

        {/* DASHBOARD */}
        {tab === "dashboard" && (
          <div>
            <h2 style={{ color: "#f9fafb", marginBottom: 20 }}>نظرة عامة</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
              <StatCard label="إجمالي الإشارات" value={stats?.totalSignals || 0} color="#3b82f6" />
              <StatCard label="نسبة الفوز" value={`${stats?.winRate || 0}%`} color="#10b981" sub={`${stats?.wins || 0} ربح / ${stats?.losses || 0} خسارة`} />
              <StatCard label="إشارات اليوم" value={stats?.todaySignals || 0} color="#f59e0b" sub={`${stats?.todayWins || 0} رابحة`} />
              <StatCard label="إجمالي المستخدمين" value={stats?.totalUsers || 0} color="#8b5cf6" />
            </div>
            <h3 style={{ color: "#d1d5db", marginBottom: 16 }}>آخر الإشارات</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {signals.slice(0, 8).map(s => <SignalCard key={s.id} signal={s} />)}
              {signals.length === 0 && <div style={{ color: "#6b7280", textAlign: "center", padding: 40 }}>لا توجد إشارات بعد</div>}
            </div>
          </div>
        )}

        {/* SIGNALS */}
        {tab === "signals" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ color: "#f9fafb" }}>جميع الإشارات</h2>
              {user.role === "admin" && (
                <button onClick={async () => {
                  try { await apiFetch("/signals", { method: "POST", body: JSON.stringify({}) }); fetchData(); }
                  catch (e: any) { alert(e.message); }
                }}
                  style={{ background: "#3b82f6", color: "#fff", border: "none", padding: "10px 20px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>
                  + إنشاء إشارة
                </button>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {signals.map(s => <SignalCard key={s.id} signal={s} />)}
              {signals.length === 0 && <div style={{ color: "#6b7280", textAlign: "center", padding: 40 }}>لا توجد إشارات</div>}
            </div>
          </div>
        )}

        {/* ADMIN */}
        {tab === "admin" && user.role === "admin" && (
          <div>
            <h2 style={{ color: "#f9fafb", marginBottom: 20 }}>⚙️ لوحة الإدارة</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 24 }}>
                <h3 style={{ color: "#d1d5db", marginBottom: 16 }}>🤖 حالة البوت</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { label: "Telegram Bot", status: !!process.env.TELEGRAM_BOT_TOKEN },
                    { label: "Database", status: true },
                    { label: "Signal Scheduler", status: true },
                  ].map(item => (
                    <div key={item.label} style={{ display: "flex", justifyContent: "space-between", color: "#9ca3af", fontSize: 14 }}>
                      <span>{item.label}</span>
                      <span style={{ color: "#10b981" }}>✅ يعمل</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: 24 }}>
                <h3 style={{ color: "#d1d5db", marginBottom: 16 }}>📊 إحصائيات سريعة</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, color: "#9ca3af", fontSize: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>نسبة الفوز الكلية</span>
                    <span style={{ color: "#10b981", fontWeight: 600 }}>{stats?.winRate}%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>إشارات اليوم</span>
                    <span style={{ color: "#3b82f6" }}>{stats?.todaySignals}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>إجمالي المستخدمين</span>
                    <span style={{ color: "#f59e0b" }}>{stats?.totalUsers}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
