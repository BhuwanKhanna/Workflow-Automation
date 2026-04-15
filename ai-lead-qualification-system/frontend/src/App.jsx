import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Filter, Flame, LogOut, Send, ShieldCheck, Sparkles, Target, TrendingUp } from "lucide-react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5002/api"
});

const authStorageKey = "lead-suite-auth";
const scoreColors = { hot: "#f97316", warm: "#facc15", cold: "#38bdf8" };

function App() {
  // Each project stores auth separately so running them side by side does not clash.
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem(authStorageKey);
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (session?.token) {
      api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
      localStorage.setItem(authStorageKey, JSON.stringify(session));
    } else {
      delete api.defaults.headers.common.Authorization;
      localStorage.removeItem(authStorageKey);
    }
  }, [session]);

  return (
    <Routes>
      <Route path="/" element={<LeadCapturePage />} />
      <Route path="/login" element={<AuthPage setSession={setSession} />} />
      <Route
        path="/dashboard"
        element={
          session ? (
            <DashboardPage session={session} onLogout={() => setSession(null)} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}

function LeadCapturePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    budget: "",
    notes: ""
  });
  const [message, setMessage] = useState("");

  const submitLead = async (event) => {
    event.preventDefault();

    try {
      const { data } = await api.post("/leads", { ...form, budget: Number(form.budget || 0) });
      setMessage(`Lead captured as ${data.scoreLabel.toUpperCase()} (${data.scoreValue}/100).`);
      setForm({ name: "", email: "", phone: "", company: "", budget: "", notes: "" });
    } catch (error) {
      setMessage(error.response?.data?.message || "Lead submission failed.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-card grid w-full max-w-6xl overflow-hidden rounded-[30px] lg:grid-cols-[0.95fr_1.05fr]">
        <div className="bg-[linear-gradient(180deg,rgba(234,88,12,0.95),rgba(180,83,9,0.88))] p-10 text-white">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">
            <Sparkles size={16} />
            Sales Automation Suite
          </div>
          <h1 className="mt-8 text-4xl font-semibold">AI Lead Qualification & Sales Automation</h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-orange-50/90">
            Capture inbound demand, score intent with AI, route hot leads instantly, and monitor pipeline health from a clean CRM-style dashboard.
          </p>
          <div className="mt-10 grid gap-4">
            {[
              "Public lead capture form",
              "AI hot, warm, cold scoring",
              "Auto follow-up email and Slack alerts",
              "Dashboard cards, funnel analytics, and stages"
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-white/15 bg-black/10 p-4 text-sm">
                {item}
              </div>
            ))}
          </div>
        </div>
        <div className="p-8 lg:p-10">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-amber-200/70">Lead Capture</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Tell us about your project</h2>
            </div>
            <a href="/login" className="rounded-2xl border border-amber-400/30 px-4 py-2 text-sm text-amber-200">
              Admin Login
            </a>
          </div>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={submitLead}>
            {[
              ["name", "Full name"],
              ["email", "Work email"],
              ["phone", "Phone"],
              ["company", "Company"],
              ["budget", "Budget"]
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-2 block text-sm text-slate-300">{label}</span>
                <input
                  type={key === "email" ? "email" : "text"}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 outline-none focus:border-amber-400"
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                />
              </label>
            ))}
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm text-slate-300">Notes</span>
              <textarea
                rows="4"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 outline-none focus:border-amber-400"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Goals, timeline, or context"
              />
            </label>
            <button className="md:col-span-2 rounded-2xl bg-amber-400 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-300">
              Submit lead
            </button>
          </form>
          {message && <p className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">{message}</p>}
        </div>
      </div>
    </div>
  );
}

function AuthPage({ setSession }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "Sales Admin",
    email: "admin@workflow-suite.dev",
    password: "Admin@123"
  });
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      setSession(data);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to continue.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-card w-full max-w-xl rounded-[28px] p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm text-amber-100">
          <ShieldCheck size={16} />
          Default admin: admin@workflow-suite.dev / Admin@123
        </div>
        <h1 className="mt-6 text-3xl font-semibold text-white">Sales admin access</h1>
        <div className="mt-6 flex gap-2 rounded-full bg-slate-900/70 p-1">
          {["login", "signup"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-medium capitalize transition ${
                mode === item ? "bg-amber-400 text-slate-950" : "text-slate-300"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <input
              className="w-full rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 outline-none focus:border-amber-400"
              placeholder="Full name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          )}
          <input
            type="email"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 outline-none focus:border-amber-400"
            placeholder="Email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <input
            type="password"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3 outline-none focus:border-amber-400"
            placeholder="Password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          {error && <p className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">{error}</p>}
          <button className="w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-slate-950 hover:bg-amber-300">
            {mode === "login" ? "Open CRM dashboard" : "Create sales admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

function DashboardPage({ session, onLogout }) {
  const [dashboard, setDashboard] = useState({
    stats: {},
    funnel: [],
    stageMix: [],
    leads: []
  });
  const [stageFilter, setStageFilter] = useState("all");

  const loadDashboard = async () => {
    const { data } = await api.get("/leads/dashboard");
    setDashboard(data);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const visibleLeads = useMemo(
    () =>
      dashboard.leads.filter((lead) => stageFilter === "all" || lead.status === stageFilter),
    [dashboard.leads, stageFilter]
  );

  const updateStage = async (leadId, status) => {
    await api.patch(`/leads/${leadId}/status`, {
      status,
      lastAction: `Moved to ${status}`
    });
    await loadDashboard();
  };

  return (
    <div className="min-h-screen px-4 py-6 lg:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="glass-card flex flex-col gap-4 rounded-[28px] p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-amber-200/70">CRM Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Sales control center for {session.admin.name}</h1>
            <p className="mt-2 text-sm text-slate-300">
              Track demand quality, prioritize hot leads, and keep pipeline momentum visible.
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 self-start rounded-2xl border border-slate-700 px-4 py-3 text-sm text-slate-100 hover:border-amber-400"
          >
            <LogOut size={16} />
            Logout
          </button>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Leads", value: dashboard.stats.total || 0, icon: Target },
            { label: "Hot Leads", value: dashboard.stats.hot || 0, icon: Flame },
            { label: "Warm Leads", value: dashboard.stats.warm || 0, icon: TrendingUp },
            { label: "Cold Leads", value: dashboard.stats.cold || 0, icon: Send }
          ].map((item) => (
            <div key={item.label} className="glass-card rounded-[24px] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-300">{item.label}</p>
                <item.icon size={18} className="text-amber-300" />
              </div>
              <p className="mt-6 text-4xl font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-card rounded-[28px] p-6">
            <div className="flex items-center gap-3">
              <Filter className="text-amber-300" />
              <div>
                <h2 className="text-xl font-semibold text-white">Conversion Funnel</h2>
                <p className="text-sm text-slate-300">See where leads sit across the sales journey.</p>
              </div>
            </div>
            <div className="mt-4 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <FunnelChart>
                  <Tooltip />
                  <Funnel dataKey="value" data={dashboard.funnel} isAnimationActive>
                    <LabelList position="right" fill="#fef3c7" stroke="none" dataKey="stage" />
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid gap-3">
              {dashboard.funnel.map((item) => (
                <div key={item.stage} className="flex items-center justify-between rounded-2xl bg-slate-950/40 px-4 py-3 text-sm">
                  <span className="capitalize text-slate-200">{item.stage}</span>
                  <span className="text-amber-200">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6">
            <div className="glass-card rounded-[28px] p-6">
              <h2 className="text-xl font-semibold text-white">Lead Score Mix</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Hot", value: dashboard.stats.hot || 0 },
                        { name: "Warm", value: dashboard.stats.warm || 0 },
                        { name: "Cold", value: dashboard.stats.cold || 0 }
                      ]}
                      dataKey="value"
                      innerRadius={55}
                      outerRadius={90}
                    >
                      {["hot", "warm", "cold"].map((key) => (
                        <Cell key={key} fill={scoreColors[key]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="glass-card rounded-[28px] p-6">
              <h2 className="text-xl font-semibold text-white">Stage Analytics</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.stageMix}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="stage" stroke="#cbd5e1" />
                    <YAxis stroke="#cbd5e1" />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#f59e0b" fill="rgba(245,158,11,0.35)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>

        <section className="glass-card rounded-[28px] p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">Lead Pipeline</h2>
              <p className="text-sm text-slate-300">View captured leads, their AI score, and progress through the funnel.</p>
            </div>
            <select
              className="rounded-2xl border border-slate-700 bg-slate-950/40 px-4 py-3 text-sm outline-none focus:border-amber-400"
              value={stageFilter}
              onChange={(event) => setStageFilter(event.target.value)}
            >
              <option value="all">All stages</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="proposal">Proposal</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {visibleLeads.map((lead) => (
              <article key={lead._id} className="rounded-[24px] border border-slate-800 bg-slate-950/35 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{lead.name}</h3>
                    <p className="text-sm text-slate-400">{lead.company || "Independent buyer"}</p>
                  </div>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-semibold uppercase"
                    style={{
                      background: `${scoreColors[lead.scoreLabel]}20`,
                      color: scoreColors[lead.scoreLabel]
                    }}
                  >
                    {lead.scoreLabel}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-900/50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Budget</p>
                    <p className="mt-2 text-lg font-semibold text-white">Rs. {lead.budget?.toLocaleString?.() || lead.budget}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-900/50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">AI Score</p>
                    <p className="mt-2 text-lg font-semibold text-white">{lead.scoreValue}/100</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-slate-300">{lead.notes}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["contacted", "qualified", "proposal", "won", "lost"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateStage(lead._id, status)}
                      className="rounded-xl border border-amber-400/25 px-3 py-2 text-xs text-amber-200"
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-500">Last action: {lead.lastAction}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
