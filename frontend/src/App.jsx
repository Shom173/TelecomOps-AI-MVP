import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, BarChart3, BrainCircuit, CheckCircle2,
  ChevronRight, Clipboard, Copy, Database, Download, FileText, Gauge,
  LayoutDashboard, MessageCircle, RadioTower, RefreshCw, ScanSearch,
  Search, Send, ShieldCheck, Sparkles, TrendingUp, X, Moon, Sun,
  Trash2, FileDown, Zap, Eye, EyeOff, LockKeyhole, UserRound, LogOut,
  Bell, ChevronDown, PanelLeftClose, PanelLeftOpen, KeyRound
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const FIELDS = [
  ["PRBUsageUL", "PRB usage uplink"],
  ["PRBUsageDL", "PRB usage downlink"],
  ["meanThr_DL", "Mean throughput downlink"],
  ["meanThr_UL", "Mean throughput uplink"],
  ["maxThr_DL", "Max throughput downlink"],
  ["maxThr_UL", "Max throughput uplink"],
  ["meanUE_DL", "Mean users downlink"],
  ["meanUE_UL", "Mean users uplink"],
  ["maxUE_DL", "Max users downlink"],
  ["maxUE_UL", "Max users uplink"],
  ["maxUE_UL_DL", "Max users uplink + downlink"]
];

const SAMPLE = {
  PRBUsageUL: 12.3848, PRBUsageDL: 1.4019,
  meanThr_DL: 0.3927, meanThr_UL: 0.0438,
  maxThr_DL: 16.6522, maxThr_UL: 0.6806,
  meanUE_DL: 1.1293, meanUE_UL: 1.0491,
  maxUE_DL: 5, maxUE_UL: 3, maxUE_UL_DL: 8
};

const NAV = [
  ["Overview", LayoutDashboard],
  ["Cell Analytics", RadioTower],
  ["Model Intelligence", BrainCircuit],
  ["Anomaly Detection", ScanSearch],
  ["Incident Intelligence", AlertTriangle],
  ["KPI Correlation", BarChart3],
  ["SHAP Explainability", BrainCircuit],
  ["AI Assistant", MessageCircle],
  ["Analysis Report", FileText]
];

const fmt = value => new Intl.NumberFormat("en-IN").format(Number(value || 0));
const pct = value => `${Number(value || 0).toFixed(2)}%`;
const titleCase = value => String(value || "").replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${detail}`);
  }
  return response.json();
}

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-head">
        <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Metric({ icon: Icon, label, value, note, tone = "blue" }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={18} /></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </article>
  );
}

function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

function buildReport({ overview, models, incidents }) {
  const rows = incidents?.ranked_cells || [];
  const modelRows = models?.results
    ? (Array.isArray(models.results)
      ? models.results
      : Object.entries(models.results).map(([name, values]) => ({ name, ...values })))
    : [];
  const top = rows.slice(0, 5);
  const now = new Date().toLocaleString();

  const lines = [
    "TELECOMOPS AI — DATASET-WIDE LTE ANALYSIS REPORT",
    `Generated: ${now}`,
    "Reporting period: Not available — source dataset contains time-of-day values but no calendar dates.",
    "",
    "1. EXECUTIVE SUMMARY",
    `Total measurements: ${fmt(overview?.total_records)}`,
    `Normal measurements: ${fmt(overview?.normal_records)} (${pct(overview?.normal_percentage)})`,
    `Unusual measurements: ${fmt(overview?.unusual_records)} (${pct(overview?.unusual_percentage)})`,
    `Distinct cells: ${fmt(overview?.total_cells)}`,
    `Best benchmark model: ${models?.best_model || "Not available"}`,
    `Best F1 score: ${pct(Number(models?.best_f1_score || 0) * 100)}`,
    "",
    "2. TOP HISTORICAL UNUSUAL-EVENT CELLS",
    ...top.map((cell, index) =>
      `${index + 1}. ${cell.cell}: ${cell.unusual_records}/${cell.total_records} unusual records (${pct(cell.unusual_percentage)})`
    ),
    "",
    "3. MODEL OBSERVATIONS",
    ...modelRows.map(model =>
      `${model.name}: accuracy ${pct(Number(model.accuracy || 0) * 100)}, precision ${pct(Number(model.precision || 0) * 100)}, recall ${pct(Number(model.recall || 0) * 100)}, F1 ${pct(Number(model.f1_score || 0) * 100)}`
    ),
    "",
    "4. INVESTIGATION HYPOTHESES (NOT VERIFIED RCA)",
    "- A high historical unusual-event rate identifies a cell for review; it does not identify the physical cause.",
    "- For shortlisted cells, compare uplink/downlink PRB utilisation, throughput and connected-user KPIs against a cell-specific baseline.",
    "- Correlate events with neighbouring cells and maintenance/alarm records when those data sources are available.",
    "",
    "5. RECOMMENDED NEXT ACTIONS",
    "- Review the top-ranked cells and inspect their underlying KPI records.",
    "- Validate KPI units, measurement quality and cell identifiers.",
    "- Correlate unusual measurements with alarm, configuration, transport and maintenance data before assigning root cause.",
    "- Validate the model using chronological and unseen-cell test sets before operational deployment.",
    "",
    "6. LIMITATIONS",
    "- This is a dataset-wide historical report, not a live or calendar-day network report.",
    "- The dataset does not contain full timestamps, incident tickets, resolution labels or confirmed root causes.",
    "- Model results come from a stratified random holdout benchmark; future-time and unseen-cell generalisation are not established.",
    "- Model probabilities are estimates and are not calibrated certainty.",
    "",
    "Generated by TelecomOps AI."
  ];

  return lines.join("\n");
}

function answerAssistant(question, context) {
  const q = question.toLowerCase();
  const { overview, models, incidents, cells, prediction } = context;
  const ranked = incidents?.ranked_cells || [];
  const top = ranked.slice(0, 5);
  const bestModel = models?.best_model || "the selected model";
  const f1 = pct(Number(models?.best_f1_score || 0) * 100);

  if (/top|worst|highest|risk|cell/.test(q)) {
    return [
      `The dataset contains ${fmt(overview?.total_cells)} distinct cells. The highest historical unusual-event rates are:`,
      ...top.map((c, i) => `${i + 1}. ${c.cell}: ${pct(c.unusual_percentage)} (${fmt(c.unusual_records)} unusual out of ${fmt(c.total_records)} records).`),
      "These are historical frequency rankings, not a prediction that a cell will fail next."
    ].join("\n");
  }

  if (/model|accuracy|f1|performance|precision|recall/.test(q)) {
    const results = models?.results || {};
    const entries = Array.isArray(results) ? results : Object.entries(results).map(([name, value]) => ({ name, ...value }));
    return [
      `The current best supervised model is ${bestModel}, with a benchmark F1 score of ${f1}.`,
      ...entries.map(m => `${m.name}: precision ${pct(Number(m.precision || 0) * 100)}, recall ${pct(Number(m.recall || 0) * 100)}, F1 ${pct(Number(m.f1_score || 0) * 100)}.`),
      "This benchmark used a stratified random holdout split. It does not establish future-time or unseen-cell performance."
    ].join("\n");
  }

  if (/predict|prediction|anomal|measurement|kpi/.test(q) && prediction) {
    return [
      `Most recent model result: ${prediction.classification} (prediction ${prediction.prediction}).`,
      `Estimated unusual probability: ${prediction.unusual_probability == null ? "not returned" : pct(Number(prediction.unusual_probability) * 100)}.`,
      `Model: ${prediction.model || bestModel}.`,
      "Interpretation: this is a model estimate for the submitted KPI vector, not a guaranteed diagnosis or future fault forecast.",
      "Next checks: validate the KPI units and compare PRB utilisation, throughput and user-load values with the relevant cell baseline."
    ].join("\n");
  }

  if (/root cause|rca|cause|why|troubleshoot|recommend|action|fix/.test(q)) {
    const selected = top[0];
    return [
      "RCA status: no verified root-cause records are available in this dataset. I can provide investigation hypotheses, not confirm a cause.",
      selected
        ? `A useful starting point is ${selected.cell}, which has the highest historical unusual-event rate (${pct(selected.unusual_percentage)}).`
        : "Select a cell from Incident Intelligence to choose an investigation target.",
      "Investigation sequence:",
      "1. Validate the measurement timestamp, cell identity and KPI units.",
      "2. Compare uplink/downlink PRB utilisation and throughput against that cell's baseline.",
      "3. Check connected-user levels and neighbouring-cell behaviour.",
      "4. Correlate with alarm, transport, configuration and maintenance records.",
      "5. Record supporting evidence before assigning a root cause."
    ].join("\n");
  }

  if (/report|summary|today|day|daily/.test(q)) {
    return [
      `Dataset-wide summary: ${fmt(overview?.total_records)} measurements across ${fmt(overview?.total_cells)} cells.`,
      `${fmt(overview?.unusual_records)} measurements are labelled unusual (${pct(overview?.unusual_percentage)}).`,
      `Best model: ${bestModel}, F1 ${f1}.`,
      "A true daily report cannot be produced from this source because it contains time-of-day values but no calendar dates. Use Analysis Report to export the dataset-wide report."
    ].join("\n");
  }

  return [
    "I can help investigate the loaded LTE dataset.",
    `Current scope: ${fmt(overview?.total_records)} historical measurements across ${fmt(overview?.total_cells)} cells; ${fmt(overview?.unusual_records)} are labelled unusual.`,
    `Best benchmark model: ${bestModel} (F1 ${f1}).`,
    "Try asking: “Which cells have the highest unusual rates?”, “Explain model performance”, “What should I check for RCA?”, or “Explain my latest prediction”.",
    "Note: this assistant currently uses grounded dataset rules and the existing ML prediction API. A connected large language model has not been configured yet."
  ].join("\n");
}

function correlationColor(value) {
  const strength = Math.min(1, Math.abs(value));
  if (value >= 0) return `rgba(38, 160, 126, ${0.12 + strength * 0.72})`;
  return `rgba(91, 123, 220, ${0.12 + strength * 0.72})`;
}

export default function App() {
  const [tab, setTab] = useState("Overview");
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("telecomops-theme");
      if (saved) return saved;
      return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch { return "dark"; }
  });
  const [authenticated, setAuthenticated] = useState(false);
  const [loginUser, setLoginUser] = useState(() => {
    try { return localStorage.getItem("telecomops-demo-user") || ""; } catch { return ""; }
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberUser, setRememberUser] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [toast, setToast] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [overview, setOverview] = useState(null);
  const [models, setModels] = useState(null);
  const [cells, setCells] = useState([]);
  const [incidents, setIncidents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cellSearch, setCellSearch] = useState("");
  const [incidentSearch, setIncidentSearch] = useState("");
  const [selectedCell, setSelectedCell] = useState("");
  const [sortBy, setSortBy] = useState("unusual_percentage");
  const [sortDirection, setSortDirection] = useState("desc");
  const [form, setForm] = useState(SAMPLE);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [predictError, setPredictError] = useState("");
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantMessages, setAssistantMessages] = useState([
    { role: "assistant", text: "Hello! I'm the TelecomOps AI analysis assistant. I can explain the dataset, rank unusual cells, interpret model results and suggest evidence-based investigation steps. What would you like to investigate?" }
  ]);
  const [reportReady, setReportReady] = useState(false);
  const [correlationData, setCorrelationData] = useState(null);
  const [correlationError, setCorrelationError] = useState("");
  const [shapData, setShapData] = useState(null);
  const [shapError, setShapError] = useState("");
  const [shapRow, setShapRow] = useState("0");
  const [shapLoading, setShapLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [o, m, c, i] = await Promise.all([
        api("/api/lte/overview"),
        api("/api/lte/models"),
        api("/api/lte/cells"),
        api("/api/lte/incidents")
      ]);
      setOverview(o);
      setModels(m);
      setCells(Array.isArray(c) ? c : []);
      setIncidents(i);
      setReportReady(true);
    } catch (err) {
      setError(`Unable to load LTE data from ${API}. ${err.message}. Check that FastAPI is running.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (tab !== "KPI Correlation" || correlationData) return;
    api("/api/lte/analytics/correlations")
      .then(setCorrelationData)
      .catch(err => setCorrelationError(err.message));
  }, [tab, correlationData]);

  async function loadShapExplanation() {
    setShapLoading(true);
    setShapError("");
    try {
      const result = await api(`/api/lte/analytics/shap?row_index=${encodeURIComponent(shapRow)}`);
      setShapData(result);
    } catch (err) {
      setShapError(err.message);
      setShapData(null);
    } finally {
      setShapLoading(false);
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("telecomops-theme", theme); } catch {}
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    if (!loginUser.trim() || !loginPassword) {
      setLoginError("Enter both your username and password.");
      return;
    }
    setLoginBusy(true);
    await new Promise(resolve => window.setTimeout(resolve, 650));
    if (loginUser.trim() === "demo_user_4821" && loginPassword === "Glass@2026") {
      setAuthenticated(true);
      setLoginPassword("");
      if (rememberUser) {
        try { localStorage.setItem("telecomops-demo-user", loginUser.trim()); } catch {}
      } else {
        try { localStorage.removeItem("telecomops-demo-user"); } catch {}
      }
      setToast("Welcome to TelecomOps AI. Login successful.");
    } else {
      setLoginError("The username or password is incorrect. Please try again.");
    }
    setLoginBusy(false);
  }

  function handleLogout() {
    setAuthenticated(false);
    setProfileOpen(false);
    setLoginPassword("");
    setTab("Overview");
    setToast("You have been logged out.");
  }

  const modelRows = useMemo(() => {
    const results = models?.results || {};
    return Array.isArray(results)
      ? results
      : Object.entries(results).map(([name, values]) => ({ name, ...values }));
  }, [models]);

  const filteredCells = useMemo(() => {
    const rows = cells.filter(cell => String(cell.CellName).toLowerCase().includes(cellSearch.toLowerCase()));
    return [...rows].sort((a, b) => {
      const delta = Number(a[sortBy] || 0) - Number(b[sortBy] || 0);
      return sortDirection === "asc" ? delta : -delta;
    });
  }, [cells, cellSearch, sortBy, sortDirection]);

  const rankedIncidents = useMemo(() => {
    const rows = incidents?.ranked_cells || [];
    return rows.filter(cell => String(cell.cell).toLowerCase().includes(incidentSearch.toLowerCase()));
  }, [incidents, incidentSearch]);

  const selectedCellData = useMemo(() => {
    return (incidents?.ranked_cells || []).find(cell => cell.cell === selectedCell) || null;
  }, [incidents, selectedCell]);

  const distribution = overview ? [
    { name: "Normal", value: overview.normal_records || 0, color: "#37c99a" },
    { name: "Unusual", value: overview.unusual_records || 0, color: "#f2a451" }
  ] : [];

  async function predict(event) {
    event.preventDefault();
    setPredicting(true);
    setPrediction(null);
    setPredictError("");
    try {
      const body = {};
      FIELDS.forEach(([key]) => { body[key] = Number(form[key]); });
      const result = await api("/api/lte/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      setPrediction(result);
    } catch (err) {
      setPredictError(err.message);
    } finally {
      setPredicting(false);
    }
  }

  function askAssistant(question = assistantInput) {
    const clean = question.trim();
    if (!clean) return;
    const response = answerAssistant(clean, { overview, models, incidents, cells, prediction });
    setAssistantMessages(old => [
      ...old,
      { role: "user", text: clean },
      { role: "assistant", text: response }
    ]);
    setAssistantInput("");
  }

  function downloadConversation() {
    const transcript = assistantMessages.map(message =>
      `${message.role.toUpperCase()}\n${message.text}`
    ).join("\n\n");
    const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TelecomOps_AI_Assistant_Conversation.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      window.prompt("Copy the text below:", text);
    }
  }

  function downloadReport() {
    const content = buildReport({ overview, models, incidents });
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TelecomOps_AI_Dataset_Analysis_Report.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function downloadCellCsv(source = "incidents") {
    const escapeCsv = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const isCellAnalytics = source === "cells";
    const rows = isCellAnalytics ? filteredCells : (incidents?.ranked_cells || []);
    const header = isCellAnalytics
      ? ["Cell", "Total records", "Normal records", "Unusual records", "Unusual percentage"]
      : ["Rank", "Cell", "Risk", "Total records", "Unusual records", "Normal records", "Unusual percentage", "Recommendation"];
    const csvRows = rows.map(row => isCellAnalytics
      ? [row.CellName, row.total_records, row.normal_records, row.unusual_records, row.unusual_percentage].map(escapeCsv).join(",")
      : [row.rank, row.cell, row.risk_level, row.total_records, row.unusual_records,
          row.normal_records, row.unusual_percentage, row.recommendation].map(escapeCsv).join(",")
    );
    const csv = [header.map(escapeCsv).join(","), ...csvRows].join("\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isCellAnalytics
      ? "TelecomOps_AI_Filtered_Cell_Analytics.csv"
      : "TelecomOps_AI_Incident_Ranking.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const nav = NAV;
  if (!authenticated) {
    return (
      <div className={`auth-screen ${theme}`} data-theme={theme}>
        <div className="auth-ambient auth-ambient-one" />
        <div className="auth-ambient auth-ambient-two" />
        <button className="auth-theme-toggle" onClick={() => setTheme(current => current === "dark" ? "light" : "dark")} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
        <section className="auth-showcase">
          <div className="auth-brand">
            <div className="brand-icon"><Activity size={23} /></div>
            <div><b>TelecomOps <span>AI</span></b><small>NETWORK INTELLIGENCE</small></div>
          </div>
          <div className="auth-hero-copy">
            <div className="auth-kicker"><i /> INTELLIGENCE FOR CONNECTED NETWORKS</div>
            <h1>Welcome to<br /><em>the Future.</em></h1>
            <p>Turn complex LTE measurements into clearer insights, smarter investigations and evidence-led network decisions.</p>
            <div className="auth-feature-row">
              <div><BrainCircuit size={17} /><span>ML-powered insights</span></div>
              <div><ShieldCheck size={17} /><span>Evidence-led analysis</span></div>
            </div>
          </div>
          <div className="auth-orbit orbit-a" /><div className="auth-orbit orbit-b" />
          <div className="auth-glass-cube cube-a" /><div className="auth-glass-cube cube-b" />
          <div className="auth-tagline">SEE THE SIGNAL. UNDERSTAND THE NETWORK.</div>
        </section>
        <section className="auth-form-side">
          <form className="login-card" onSubmit={handleLogin}>
            <div className="login-card-mark"><LockKeyhole size={19} /></div>
            <div className="login-eyebrow">SECURE WORKSPACE ACCESS</div>
            <h2>Welcome back</h2>
            <p className="login-subtitle">Sign in to continue to your workspace.</p>
            <label className="login-label">Username</label>
            <div className="login-input-wrap"><UserRound size={17} /><input autoComplete="username" value={loginUser} onChange={e => setLoginUser(e.target.value)} placeholder="Enter your username" /></div>
            <label className="login-label">Password</label>
            <div className="login-input-wrap"><KeyRound size={17} /><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="Enter your password" /><button type="button" className="password-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            <div className="login-options"><label className="remember-option"><input type="checkbox" checked={rememberUser} onChange={e => setRememberUser(e.target.checked)} /> Remember username</label><button type="button" className="forgot-link" onClick={() => setToast("Demo access uses the credentials shown below. No password reset is configured.")}>Forgot password?</button></div>
            {loginError && <div className="login-error" role="alert"><AlertTriangle size={15} />{loginError}</div>}
            <button className="login-submit" type="submit" disabled={loginBusy}>{loginBusy ? <><span className="login-spinner" /> Signing you in…</> : <>Sign in to workspace <ChevronRight size={17} /></>}</button>
            <div className="login-divider"><span /> <small>DEMO ACCESS</small> <span /></div>
            <div className="demo-credentials"><div><small>USERNAME</small><b>demo_user_4821</b></div><div><small>PASSWORD</small><b>Glass@2026</b></div><button type="button" onClick={() => { setLoginUser("demo_user_4821"); setLoginPassword("Glass@2026"); setLoginError(""); }}>Use demo credentials</button></div>
            <p className="login-disclaimer">Prototype authentication only. Do not use real or sensitive credentials.</p>
          </form>
        </section>
        {toast && <div className="app-toast"><CheckCircle2 size={16} />{toast}</div>}
      </div>
    );
  }
  if (loading && !overview) {
    return <div className="loading"><span className="spinner" /> Loading TelecomOps AI intelligence…</div>;
  }

  return (
    <div className={`shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`} data-theme={theme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Activity size={21} /></div>
          <div><b>TelecomOps <span>AI</span></b><small>NETWORK INTELLIGENCE</small></div>
        </div>
        <div className="workspace"><i /> HISTORICAL LTE DATASET</div>
        <div className="nav-label">OPERATIONS WORKSPACE</div>
        {nav.map(([name, Icon]) => (
          <button key={name} className={`nav-item ${tab === name ? "active" : ""}`} onClick={() => setTab(name)}>
            <Icon size={17} />{name}
            {tab === name && <ChevronRight className="nav-arrow" size={14} />}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="side-db"><Database size={16} /></div>
          <div><b>Research workspace</b><small>Kaggle LTE dataset</small></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="crumb"><button className="collapse-sidebar" onClick={() => setSidebarCollapsed(v => !v)} title="Toggle sidebar">{sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>Workspace <span>/</span> <b>{tab}</b></div>
          <div className="top-actions">
            <div className="header-search"><Search size={14} /><input value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && globalSearch.trim()) { setTab(globalSearch.toLowerCase().includes("cell") ? "Cell Analytics" : globalSearch.toLowerCase().includes("model") ? "Model Intelligence" : globalSearch.toLowerCase().includes("incident") ? "Incident Intelligence" : globalSearch.toLowerCase().includes("assistant") ? "AI Assistant" : "Overview"); setCellSearch(globalSearch); setIncidentSearch(globalSearch); } }} placeholder="Search workspace…" /></div>
            <span className="data-pill"><i /> HISTORICAL DATA</span>
            <button
              className="theme-toggle"
              onClick={() => setTheme(current => current === "dark" ? "light" : "dark")}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
            <div className="header-popover-wrap">
              <button className="icon-btn notification-trigger" onClick={() => { setNotificationsOpen(v => !v); setProfileOpen(false); }} title="Notifications"><Bell size={16} /><i /></button>
              {notificationsOpen && <div className="header-popover"><b>Notifications</b><p><span className="notification-dot" /> Dataset connection available</p><p><span className="notification-dot muted-dot" /> Historical data only — no live alerts</p></div>}
            </div>
            <button className="icon-btn" onClick={load} title="Refresh data" disabled={loading}><RefreshCw size={16} /></button>
            <div className="header-popover-wrap">
              <button className="profile-trigger" onClick={() => { setProfileOpen(v => !v); setNotificationsOpen(false); }}><span className="profile-avatar">DU</span><span className="profile-trigger-name">Demo User</span><ChevronDown size={14} /></button>
              {profileOpen && <div className="header-popover profile-menu"><b>Demo User</b><small>demo_user_4821</small><button onClick={handleLogout}><LogOut size={14} /> Sign out</button></div>}
            </div>
          </div>
        </header>

        <div className="content">
          {error && <div className="error"><AlertTriangle size={17} />{error}</div>}

          <div className="page-heading">
            <div>
              <div className="eyebrow">TELECOM NETWORK ANALYTICS <span>•</span> LTE ANOMALY DETECTION</div>
              <h1>{tab === "Overview" ? "Network overview" : tab}</h1>
              <p>Historical LTE measurements, machine-learning inference and evidence-led investigation.</p>
            </div>
            <button className="refresh" onClick={load} disabled={loading}><RefreshCw size={15} /> {loading ? "Refreshing…" : "Refresh data"}</button>
          </div>

          {tab === "Overview" && overview && <>
            <div className="notice"><Database size={15} /><span><b>Historical research dataset</b> — not live network telemetry. The source does not contain calendar dates.</span></div>
            <div className="stat-grid">
              <Metric icon={Database} label="Total measurements" value={fmt(overview.total_records)} note="Historical LTE records" />
              <Metric icon={ShieldCheck} label="Normal measurements" value={fmt(overview.normal_records)} note={`${pct(overview.normal_percentage)} of dataset`} tone="green" />
              <Metric icon={AlertTriangle} label="Unusual measurements" value={fmt(overview.unusual_records)} note={`${pct(overview.unusual_percentage)} of dataset`} tone="orange" />
              <Metric icon={RadioTower} label="LTE cells" value={fmt(overview.total_cells)} note="Distinct cell identifiers" tone="purple" />
            </div>
            <div className="two-col">
              <Panel title="Measurement classification" subtitle="Distribution of labelled LTE records">
                <div className="distribution">
                  <div className="donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={distribution} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="88%" paddingAngle={3} stroke="none">
                          {distribution.map(item => <Cell key={item.name} fill={item.color} />)}
                        </Pie>
                        <Tooltip formatter={value => fmt(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center"><b>{pct(overview.unusual_percentage)}</b><small>UNUSUAL</small></div>
                  </div>
                  <div className="legend">
                    {distribution.map(item => (
                      <div key={item.name}>
                        <i style={{ background: item.color }} />
                        <span><b>{item.name}</b><small>{fmt(item.value)} records</small></span>
                        <strong>{pct(item.value / Math.max(1, overview.total_records) * 100)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
              <Panel title="Model snapshot" subtitle="Best supervised model in the benchmark">
                <div className="model-box"><div className="model-orb"><BrainCircuit size={21} /></div><div><small>SELECTED MODEL</small><h2>{models?.best_model || "—"}</h2></div></div>
                <div className="score-line"><span>F1 score</span><b>{pct(Number(models?.best_f1_score || 0) * 100)}</b></div>
                <div className="score-track"><i style={{ width: `${Number(models?.best_f1_score || 0) * 100}%` }} /></div>
                <p className="muted">Stratified random holdout benchmark. Future-time and unseen-cell performance have not been established.</p>
                <button className="text-link" onClick={() => setTab("Model Intelligence")}>Explore model comparison <ChevronRight size={14} /></button>
              </Panel>
            </div>
            <Panel title="Historical cell hotspots" subtitle="Highest unusual-measurement rates">
              <CellBars cells={[...(incidents?.ranked_cells || [])].slice(0, 8).map(cell => ({ CellName: cell.cell, unusual_percentage: cell.unusual_percentage }))} />
              <button className="text-link" onClick={() => setTab("Incident Intelligence")}>Open incident investigation <ChevronRight size={14} /></button>
            </Panel>
          </>}

          {tab === "Cell Analytics" && <>
            <div className="stat-grid compact">
              <Metric icon={RadioTower} label="Cells analysed" value={fmt(cells.length)} note="Unique LTE cells" tone="purple" />
              <Metric icon={AlertTriangle} label="Unusual records" value={fmt(overview?.unusual_records)} note="Across all cells" tone="orange" />
              <Metric icon={Activity} label="Dataset size" value={fmt(overview?.total_records)} note="Historical observations" />
              <Metric icon={Gauge} label="Unusual share" value={pct(overview?.unusual_percentage)} note="Overall labelled rate" tone="green" />
            </div>
            <Panel title="Cell performance explorer" subtitle="Search, sort and select a cell for investigation" action={
              <input className="search" placeholder="Search cell…" value={cellSearch} onChange={event => setCellSearch(event.target.value)} />
            }>
              <div className="toolbar-row">
                <label className="inline-select">Sort by
                  <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
                    <option value="unusual_percentage">Unusual rate</option>
                    <option value="unusual_records">Unusual records</option>
                    <option value="total_records">Total records</option>
                  </select>
                </label>
                <button className="secondary" onClick={() => setSortDirection(old => old === "desc" ? "asc" : "desc")}>
                  {sortDirection === "desc" ? "Highest first ↓" : "Lowest first ↑"}
                </button>
                <button className="secondary" onClick={() => downloadCellCsv("cells")}><Download size={14} /> Export filtered CSV</button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>CELL</th><th>TOTAL RECORDS</th><th>NORMAL</th><th>UNUSUAL</th><th>UNUSUAL RATE</th><th>INVESTIGATE</th></tr></thead>
                  <tbody>
                    {filteredCells.map(cell => (
                      <tr key={cell.CellName}>
                        <td className="mono">{cell.CellName}</td><td>{fmt(cell.total_records)}</td><td>{fmt(cell.normal_records)}</td><td>{fmt(cell.unusual_records)}</td>
                        <td className="rate">{pct(cell.unusual_percentage)}</td>
                        <td><button className="table-action" onClick={() => { setSelectedCell(cell.CellName); setTab("Incident Intelligence"); }}>Investigate</button></td>
                      </tr>
                    ))}
                    {!filteredCells.length && <tr><td colSpan="6">No matching cells found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>}

          {tab === "Model Intelligence" && <>
            <div className="notice"><BrainCircuit size={15} /><span>Benchmark results use a stratified random holdout split. They do not establish future-time or unseen-cell generalisation.</span></div>
            <div className="stat-grid compact">
              <Metric icon={BrainCircuit} label="Best supervised model" value={models?.best_model || "—"} note="Selected by F1 score" tone="purple" />
              <Metric icon={Gauge} label="Best F1 score" value={pct(Number(models?.best_f1_score || 0) * 100)} note="Random holdout benchmark" tone="green" />
              <Metric icon={BarChart3} label="Models compared" value={fmt(modelRows.length)} note="Supervised and unsupervised" />
              <Metric icon={Database} label="Evaluation records" value={fmt(overview?.total_records)} note="Labelled LTE dataset" />
            </div>
            <Panel title="Model comparison" subtitle="Accuracy, precision, recall and F1 score">
              <div className="table-wrap">
                <table><thead><tr><th>MODEL</th><th>ACCURACY</th><th>PRECISION</th><th>RECALL</th><th>F1 SCORE</th></tr></thead>
                  <tbody>{modelRows.map((model, index) => (
                    <tr key={model.name || index}>
                      <td><b>{titleCase(model.name)}</b>{model.name === models?.best_model && <span className="best-tag">BEST</span>}</td>
                      <td>{pct(Number(model.accuracy || 0) * 100)}</td><td>{pct(Number(model.precision || 0) * 100)}</td><td>{pct(Number(model.recall || 0) * 100)}</td><td className="rate">{pct(Number(model.f1_score || 0) * 100)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </Panel>
            <Panel title="F1 score comparison" subtitle="Higher is better on this evaluation split">
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={modelRows.map(model => ({ name: titleCase(model.name), f1: Number(model.f1_score || 0) * 100 }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#26344c" />
                    <XAxis dataKey="name" tick={{ fill: "#91a0b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#71819b", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={value => `${Number(value).toFixed(2)}%`} />
                    <Bar dataKey="f1" fill="#7197ff" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </>}

          {tab === "Anomaly Detection" && <>
            <div className="notice"><ScanSearch size={15} /><span>Submit one measurement using the 11 KPI features. The trained Random Forest model classifies it as normal or unusual.</span></div>
            <div className="two-col prediction-grid">
              <Panel title="LTE KPI input" subtitle="Enter non-negative values for one measurement">
                <form onSubmit={predict}>
                  <div className="fields">
                    {FIELDS.map(([key, label]) => (
                      <label key={key}>{label}
                        <input type="number" min="0" step="any" required value={form[key]} onChange={event => setForm(old => ({ ...old, [key]: event.target.value }))} />
                      </label>
                    ))}
                  </div>
                  <div className="form-actions">
                    <button type="button" className="secondary" onClick={() => { setForm(SAMPLE); setPrediction(null); setPredictError(""); }}>Reset sample</button>
                    <button className="primary" disabled={predicting}>{predicting ? "Analysing…" : <><ScanSearch size={15} /> Run ML prediction</>}</button>
                  </div>
                </form>
                {predictError && <div className="error inline-error">{predictError}</div>}
              </Panel>
              <Panel title="Prediction and interpretation" subtitle="Random Forest inference for the submitted KPI values">
                {!prediction ? <Empty><ScanSearch size={25} /><b>Awaiting measurement</b><span>Submit the KPI form to see the classification and probability estimate.</span></Empty> : (
                  <div className="result">
                    <div className={`result-status ${prediction.prediction === 1 ? "unusual" : "normal"}`}>
                      {prediction.prediction === 1 ? <AlertTriangle size={23} /> : <CheckCircle2 size={23} />}
                      <div><small>MODEL CLASSIFICATION</small><h2>{prediction.classification}</h2></div>
                    </div>
                    <div className="score-line"><span>Unusual probability estimate</span><b>{prediction.unusual_probability == null ? "Unavailable" : pct(prediction.unusual_probability * 100)}</b></div>
                    {prediction.unusual_probability != null && <div className="score-track"><i className={prediction.prediction === 1 ? "orange-fill" : ""} style={{ width: `${Math.min(100, prediction.unusual_probability * 100)}%` }} /></div>}
                    <div className="result-detail"><span>Model</span><b>{prediction.model}</b></div>
                    <p className="muted">{prediction.explanation}</p>
                    <p className="disclaimer">{prediction.disclaimer} Probability is a model estimate, not calibrated certainty.</p>
                    <button className="secondary" onClick={() => { setTab("AI Assistant"); askAssistant("Explain my latest prediction and suggest investigation steps."); }}>Ask AI to explain this result</button>
                  </div>
                )}
              </Panel>
            </div>
          </>}

          {tab === "Incident Intelligence" && <>
            <div className="notice"><Sparkles size={15} /><span>Historical cell ranking and investigation guidance. Risk bands are preliminary and are not verified incident severity.</span></div>
            <Panel title="Incident Intelligence" subtitle="Ranked historical anomaly hotspots" action={
              <div className="panel-actions">
                <button className="secondary" onClick={() => downloadCellCsv("incidents")}><Download size={14} /> Export CSV</button>
                <button className="secondary" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button>
              </div>
            }>
              <div className="incident-summary-grid">
                <div className="incident-stat"><span>Cells analysed</span><strong>{incidents?.total_cells ?? "—"}</strong></div>
                <div className="incident-stat"><span>Unusual events</span><strong>{fmt(incidents?.total_unusual_events)}</strong></div>
                <div className="incident-stat"><span>High-priority by current rule*</span><strong>{incidents?.high_priority_cells ?? "—"}</strong></div>
                <div className="incident-stat"><span>Highest unusual rate</span><strong>{rankedIncidents.length ? pct(rankedIncidents[0].unusual_percentage) : "—"}</strong></div>
              </div>
              {selectedCellData && (
                <div className="cell-inspector">
                  <div className="cell-inspector-head">
                    <div><small>SELECTED CELL INVESTIGATION</small><h3>{selectedCellData.cell}</h3></div>
                    <button className="icon-btn" onClick={() => setSelectedCell("")} title="Close details"><X size={16} /></button>
                  </div>
                  <div className="inspector-grid">
                    <div><span>Unusual records</span><b>{fmt(selectedCellData.unusual_records)}</b></div>
                    <div><span>Historical rate</span><b>{pct(selectedCellData.unusual_percentage)}</b></div>
                    <div><span>Total observations</span><b>{fmt(selectedCellData.total_records)}</b></div>
                  </div>
                  <h4>Investigation hypotheses — not confirmed RCA</h4>
                  <ol>
                    <li>Compare PRB usage uplink/downlink against this cell's baseline.</li>
                    <li>Review mean and maximum throughput for degradation patterns.</li>
                    <li>Compare connected-user levels and neighbouring-cell behaviour.</li>
                    <li>Correlate with alarm, transport, configuration and maintenance records before concluding.</li>
                  </ol>
                  <button className="secondary" onClick={() => { setTab("AI Assistant"); askAssistant(`Provide an investigation plan for cell ${selectedCellData.cell} using its ${pct(selectedCellData.unusual_percentage)} historical unusual-event rate.`); }}>Ask AI Assistant about this cell</button>
                </div>
              )}
              <div className="incident-toolbar">
                <h3>Cell investigation ranking</h3>
                <input className="search" placeholder="Search cell…" value={incidentSearch} onChange={event => setIncidentSearch(event.target.value)} />
              </div>
              <div className="incident-table-wrap">
                <table className="incident-table">
                  <thead><tr><th>Rank</th><th>Cell</th><th>Rule band*</th><th>Unusual events</th><th>Unusual rate</th><th>Investigation guidance</th><th>Details</th></tr></thead>
                  <tbody>
                    {rankedIncidents.map(cell => (
                      <tr key={cell.cell}>
                        <td>#{cell.rank}</td><td><strong>{cell.cell}</strong></td>
                        <td><span className={`risk-label ${String(cell.risk_level).toLowerCase()}`}>{cell.risk_level}</span></td>
                        <td>{fmt(cell.unusual_records)} / {fmt(cell.total_records)}</td><td><strong>{pct(cell.unusual_percentage)}</strong></td><td>{cell.recommendation}</td>
                        <td><button className={`table-action ${selectedCell === cell.cell ? "selected" : ""}`} onClick={() => setSelectedCell(cell.cell)} aria-pressed={selectedCell === cell.cell}>Inspect</button></td>
                      </tr>
                    ))}
                    {!rankedIncidents.length && <tr><td colSpan="7">No matching cells found.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="incident-footnote">*Risk bands use preliminary thresholds. Historical unusual-event frequency is not a future fault forecast.</p>
            </Panel>
          </>}

          {tab === "AI Assistant" && <>
            <div className="notice"><BrainCircuit size={15} /><span>Dataset-grounded operations assistant. It uses loaded API results and rule-based analysis; a hosted LLM is not connected in this version.</span></div>
            <Panel title="TelecomOps AI Assistant" subtitle="Ask about cell behaviour, model results, predictions and investigation steps" action={
              <div className="panel-actions">
                <button className="secondary" onClick={downloadConversation}><FileDown size={14} /> Export chat</button>
                <button className="secondary" onClick={() => setAssistantMessages([{ role: "assistant", text: "Conversation cleared. Ask me to analyse cells, models, predictions or RCA investigation steps." }])}><Trash2 size={14} /> Clear chat</button>
              </div>
            }>
              <div className="assistant-context-strip">
                <span><i /> Dataset connected</span>
                <span>{fmt(overview?.total_records)} records</span>
                <span>{fmt(incidents?.total_cells)} cells</span>
                <span>{models?.best_model || "Model unavailable"}</span>
              </div>
              <div className="assistant-suggestions">
                {[
                  "Which cells have the highest unusual rates?",
                  "Explain the model performance.",
                  "Give me an RCA investigation checklist.",
                  "Summarise the dataset and its limitations."
                ].map(prompt => <button key={prompt} className="prompt-chip" onClick={() => askAssistant(prompt)}>{prompt}</button>)}
              </div>
              <div className="assistant-chat" aria-live="polite">
                {assistantMessages.map((message, index) => (
                  <div className={`chat-message ${message.role}`} key={index}>
                    <div className="chat-avatar">{message.role === "assistant" ? <BrainCircuit size={16} /> : "You"}</div>
                    <div className="chat-bubble">
                      <div className="chat-role">{message.role === "assistant" ? "TELECOMOPS AI" : "YOU"}</div>
                      <p>{message.text}</p>
                      {message.role === "assistant" && <button className="copy-answer" onClick={() => copyText(message.text)}><Copy size={13} /> Copy answer</button>}
                    </div>
                  </div>
                ))}
              </div>
              <form className="assistant-composer" onSubmit={event => { event.preventDefault(); askAssistant(); }}>
                <input value={assistantInput} onChange={event => setAssistantInput(event.target.value)} placeholder="Ask about cells, anomalies, models, RCA…" />
                <button className="primary" type="submit" disabled={!assistantInput.trim()}><Send size={15} /> Send</button>
              </form>
              <div className="assistant-disclaimer">Answers are derived from the available dataset and configured rules. They are not verified network diagnoses.</div>
            </Panel>
          </>}

          {tab === "KPI Correlation" && <>
            <Panel title="LTE KPI correlation explorer" subtitle="Pearson correlation across historical numeric KPI measurements">
              {correlationError && <div className="error"><AlertTriangle size={16}/>{correlationError}</div>}
              {!correlationData && !correlationError && <Empty>Loading KPI correlations…</Empty>}
              {correlationData && <>
                <div className="notice"><BarChart3 size={15}/><span>Correlation describes association, not causation. Values are calculated from the historical training dataset.</span></div>
                <div className="correlation-legend"><span>−1 strong negative</span><span>0 no linear relationship</span><span>+1 strong positive</span></div>
                <div className="correlation-scroll"><table className="correlation-table"><thead><tr><th>KPI</th>{correlationData.features.map(feature => <th key={feature}>{feature}</th>)}</tr></thead><tbody>
                  {correlationData.matrix.map(row => <tr key={row.feature}><th>{row.feature}</th>{row.values.map((value,index) => <td key={index} title={`${row.feature} / ${correlationData.features[index]}: ${Number(value).toFixed(3)}`} style={{background: correlationColor(Number(value)), color: Math.abs(Number(value)) > .55 ? "#fff" : "var(--ui-text)"}}>{Number(value).toFixed(2)}</td>)}</tr>)}
                </tbody></table></div>
                <p className="muted">Pearson coefficients range from −1 to +1. A strong relationship does not establish that one KPI causes another.</p>
              </>}
            </Panel>
          </>}

          {tab === "SHAP Explainability" && <>
            <Panel title="SHAP prediction workbench" subtitle="Understand why the model classified a historical LTE measurement — with feature values and signed contributions">
              <div className="shap-controls shap-toolbar">
                <label>Training row index <input type="number" min="0" max={correlationData?.row_count ? correlationData.row_count - 1 : 36903} value={shapRow} onChange={e => setShapRow(e.target.value)} /></label>
                <button className="primary" onClick={loadShapExplanation} disabled={shapLoading || shapRow === "" || Number(shapRow) < 0}>{shapLoading ? "Calculating explanation…" : <><BrainCircuit size={15}/> Explain prediction</>}</button>
                {shapData && <button className="secondary" onClick={() => copyText([`TelecomOps AI — SHAP explanation`,`Training row: ${shapData.row_index}`,`Prediction: ${shapData.prediction_label}`,`Unusual probability: ${pct(shapData.unusual_probability * 100)}`,`Actual label: ${shapData.actual_label}`,"",...shapData.contributions.map(x => `${x.feature}: value=${Number(x.value).toFixed(4)}, SHAP=${Number(x.shap_value).toFixed(4)}`)].join("\n"))}><Copy size={14}/> Copy explanation</button>}
              </div>
              <div className="notice"><BrainCircuit size={15}/><span>SHAP describes how the model's features influence its unusual-class output. It is model evidence, not proof of network root cause.</span></div>
              {shapError && <div className="error"><AlertTriangle size={16}/>{shapError}</div>}
              {!shapData && !shapError && <div className="shap-empty"><div className="shap-empty-icon"><Sparkles size={22}/></div><b>Ready to explain a prediction</b><span>Choose a training row and select “Explain prediction” to inspect its model output and KPI contributions.</span></div>}
              {shapData && <>
                <div className="shap-kpi-grid">
                  <article className="shap-stat"><span>Model classification</span><strong className={shapData.prediction === 1 ? "is-unusual" : "is-normal"}>{shapData.prediction_label}</strong><small>Training row #{shapData.row_index}</small></article>
                  <article className="shap-stat"><span>Unusual-class probability</span><strong>{pct(shapData.unusual_probability * 100)}</strong><div className="shap-prob-track"><i style={{width:`${Math.max(0,Math.min(100,shapData.unusual_probability * 100))}%`}}/></div></article>
                  <article className="shap-stat"><span>Actual dataset label</span><strong>{shapData.actual_label === null ? "Unavailable" : shapData.actual_label === 1 ? "Unusual" : "Normal"}</strong><small>{shapData.actual_label === null ? "No ground-truth label" : shapData.actual_label === shapData.prediction ? "Prediction matches label" : "Prediction differs from label"}</small></article>
                  <article className="shap-stat"><span>Features explained</span><strong>{shapData.contributions.length}</strong><small>Historical KPI inputs</small></article>
                </div>
                <div className="shap-analysis-grid">
                  <section className="shap-visual-card">
                    <div className="shap-section-head"><div><h4>Feature contribution analysis</h4><p>Positive values push towards unusual; negative values push away</p></div><div className="shap-legend"><span className="positive-dot"/> Towards unusual <span className="negative-dot"/> Away from unusual</div></div>
                    <div className="shap-diverging-chart">
                      {shapData.contributions.map(item => {
                        const max = shapData.max_abs_shap || 1;
                        const width = Math.max(1.5, Math.min(100, Math.abs(Number(item.shap_value)) / max * 100));
                        const positive = Number(item.shap_value) >= 0;
                        return <div className="shap-diverging-row" key={item.feature}>
                          <div className="shap-feature-name" title={item.feature}>{item.feature}</div>
                          <div className="shap-axis-track"><div className={`shap-bar-half ${positive ? "right" : "left"}`}><i className={positive ? "positive" : "negative"} style={{width:`${width}%`}}/></div><span className="shap-zero-line"/></div>
                          <strong className={`shap-number ${positive ? "positive-text" : "negative-text"}`}>{positive ? "+" : ""}{Number(item.shap_value).toFixed(4)}</strong>
                        </div>;
                      })}
                    </div>
                  </section>
                  <section className="shap-visual-card shap-insights-card">
                    <div className="shap-section-head"><div><h4>Model interpretation</h4><p>Automatically summarized from returned SHAP values</p></div><Sparkles size={18}/></div>
                    {(() => { const ranked = [...shapData.contributions].sort((a,b) => Math.abs(b.shap_value)-Math.abs(a.shap_value)); const top = ranked[0]; const toward = ranked.filter(x => x.shap_value > 0).length; const away = ranked.filter(x => x.shap_value < 0).length; return <>
                      <div className="shap-lead-insight"><span>Strongest contributing feature</span><b>{top?.feature || "—"}</b><strong className={top?.shap_value >= 0 ? "positive-text" : "negative-text"}>{top?.shap_value > 0 ? "+" : ""}{Number(top?.shap_value || 0).toFixed(4)}</strong></div>
                      <p className="shap-insight-copy">For this record, <b>{top?.feature || "the available KPIs"}</b> has the largest absolute SHAP contribution and pushes the model {top?.shap_value >= 0 ? "towards" : "away from"} the unusual class.</p>
                      <div className="shap-direction-counts"><span><i className="positive-dot"/> {toward} features towards unusual</span><span><i className="negative-dot"/> {away} features away from unusual</span></div>
                      <div className="shap-top-list"><b>Top contributing KPIs</b>{ranked.slice(0,3).map((item,index)=><div key={item.feature}><span>{index+1}. {item.feature}</span><strong className={item.shap_value >= 0 ? "positive-text" : "negative-text"}>{item.shap_value > 0 ? "+" : ""}{Number(item.shap_value).toFixed(4)}</strong></div>)}</div>
                    </>; })()}
                  </section>
                </div>
                <section className="shap-visual-card shap-values-card"><div className="shap-section-head"><div><h4>Historical KPI values</h4><p>Input values for the selected training row, shown alongside their SHAP impact</p></div></div>
                  <div className="shap-values-table-wrap"><table className="shap-values-table"><thead><tr><th>KPI feature</th><th>Observed value</th><th>SHAP contribution</th><th>Direction</th></tr></thead><tbody>{shapData.contributions.map(item=><tr key={item.feature}><td>{item.feature}</td><td>{Number(item.value).toLocaleString("en-IN",{maximumFractionDigits:4})}</td><td className={item.shap_value >= 0 ? "positive-text" : "negative-text"}>{item.shap_value > 0 ? "+" : ""}{Number(item.shap_value).toFixed(4)}</td><td><span className={`shap-direction-pill ${item.shap_value >= 0 ? "toward" : "away"}`}>{item.shap_value >= 0 ? "Towards unusual" : "Away from unusual"}</span></td></tr>)}</tbody></table></div>
                </section>
                <div className="shap-footnote"><ShieldCheck size={16}/><span><b>Interpretation guardrail:</b> SHAP explains the model's behaviour for this observation. A high contribution from a KPI does not establish congestion, service impact, or root cause. Validate with network counters, alarms, logs and operational context.</span></div>
              </>}
            </Panel>
          </>}

          {tab === "Analysis Report" && <>
            <div className="notice"><FileText size={15} /><span>Report covers the complete available research dataset. Calendar-day reporting is unavailable because source records do not include dates.</span></div>
            <div className="stat-grid compact">
              <Metric icon={Database} label="Measurements analysed" value={fmt(overview?.total_records)} note="Entire loaded dataset" />
              <Metric icon={AlertTriangle} label="Unusual observations" value={fmt(overview?.unusual_records)} note={pct(overview?.unusual_percentage)} tone="orange" />
              <Metric icon={RadioTower} label="Cells included" value={fmt(overview?.total_cells)} note="Distinct cell identifiers" tone="purple" />
              <Metric icon={BrainCircuit} label="Best model F1" value={pct(Number(models?.best_f1_score || 0) * 100)} note={models?.best_model || "Model unavailable"} tone="green" />
            </div>
            <Panel title="Executive analysis report" subtitle="Observations, model performance, investigation hypotheses and recommended actions" action={
              <button className="primary" onClick={downloadReport}><Download size={15} /> Download report</button>
            }>
              <div className="report-section">
                <h4>1. Overall observations</h4>
                <p>The loaded dataset contains <b>{fmt(overview?.total_records)}</b> LTE measurements across <b>{fmt(overview?.total_cells)}</b> cells. <b>{fmt(overview?.unusual_records)}</b> records are labelled unusual ({pct(overview?.unusual_percentage)}).</p>
              </div>
              <div className="report-section">
                <h4>2. Highest historical unusual-event rates</h4>
                <ol>{(incidents?.ranked_cells || []).slice(0, 5).map(cell => <li key={cell.cell}><b>{cell.cell}</b> — {pct(cell.unusual_percentage)} ({fmt(cell.unusual_records)} unusual records out of {fmt(cell.total_records)}).</li>)}</ol>
              </div>
              <div className="report-section">
                <h4>3. Model assessment</h4>
                <p><b>{models?.best_model || "Selected model"}</b> is the current best supervised model with an F1 score of <b>{pct(Number(models?.best_f1_score || 0) * 100)}</b> on the stratified random holdout benchmark.</p>
                <p>Future-time and unseen-cell generalisation have not been established.</p>
              </div>
              <div className="report-section">
                <h4>4. RCA status and investigation hypotheses</h4>
                <p>No confirmed incident root-cause or resolution labels are available. The data supports hotspot prioritisation, not verified RCA.</p>
                <ul>
                  <li>Compare uplink/downlink PRB usage with per-cell baselines.</li>
                  <li>Inspect throughput and connected-user indicators.</li>
                  <li>Correlate with alarms, transport, configuration and maintenance records.</li>
                </ul>
              </div>
              <div className="report-section">
                <h4>5. Recommendations</h4>
                <ul>
                  <li>Investigate the top-ranked cells using their underlying KPI measurements.</li>
                  <li>Validate KPI units and data quality before interpreting anomalies.</li>
                  <li>Obtain full timestamps and incident outcomes to support genuine forecasting and RCA validation.</li>
                  <li>Evaluate with chronological and unseen-cell splits before operational use.</li>
                </ul>
              </div>
              <div className="report-section report-warning">
                <h4>Reporting scope</h4>
                <p>This is a dataset-wide retrospective report, not a report for today's network operations. The source data contains time-of-day values but no calendar dates, live telemetry, alarms or ticket-resolution history.</p>
              </div>
            </Panel>
          </>}
        </div>

        <footer>TelecomOps AI <span>•</span> LTE anomaly detection portfolio MVP <span>•</span> Historical research data, not live telemetry</footer>
      </main>
      {toast && <div className="app-toast"><CheckCircle2 size={16} />{toast}</div>}
    </div>
  );
}

function CellBars({ cells }) {
  if (!cells?.length) return <Empty>Cell statistics are not available.</Empty>;
  const max = Math.max(...cells.map(cell => Number(cell.unusual_percentage || 0)), 1);
  return (
    <div className="cell-bars">
      {cells.map(cell => (
        <div className="cell-bar" key={cell.CellName}>
          <span>{cell.CellName}</span>
          <div><i style={{ width: `${Number(cell.unusual_percentage || 0) / max * 100}%` }} /></div>
          <b>{pct(cell.unusual_percentage)}</b>
        </div>
      ))}
    </div>
  );
}
