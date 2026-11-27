import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, BarChart3, BrainCircuit, CheckCircle2, ChevronRight, Database, Gauge, LayoutDashboard, RadioTower, RefreshCw, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const FIELDS = [
  ["PRBUsageUL", "PRB usage uplink"], ["PRBUsageDL", "PRB usage downlink"],
  ["meanThr_DL", "Mean throughput downlink"], ["meanThr_UL", "Mean throughput uplink"],
  ["maxThr_DL", "Max throughput downlink"], ["maxThr_UL", "Max throughput uplink"],
  ["meanUE_DL", "Mean users downlink"], ["meanUE_UL", "Mean users uplink"],
  ["maxUE_DL", "Max users downlink"], ["maxUE_UL", "Max users uplink"],
  ["maxUE_UL_DL", "Max users uplink + downlink"]
];
const SAMPLE = { PRBUsageUL:12.3848, PRBUsageDL:1.4019, meanThr_DL:0.3927, meanThr_UL:0.0438, maxThr_DL:16.6522, maxThr_UL:0.6806, meanUE_DL:1.1293, meanUE_UL:1.0491, maxUE_DL:5, maxUE_UL:3, maxUE_UL_DL:8 };
const fmt = n => new Intl.NumberFormat("en-IN").format(Number(n || 0));
const percent = n => `${Number(n || 0).toFixed(2)}%`;
const titleCase = s => String(s || "").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
async function api(path) {
  const r = await fetch(`${API}${path}`);
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} (${path})`);
  return r.json();
}
function Card({ icon: Icon, label, value, note, tone="blue" }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18}/></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></article>;
}
function Panel({ title, subtitle, action, children }) {
  return <section className="panel"><div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div>{action}</div>{children}</section>;
}
function Empty({ children }) { return <div className="empty">{children}</div>; }

export default function App() {
  const [tab,setTab] = useState("Overview");
  const [overview,setOverview] = useState(null);
  const [models,setModels] = useState(null);
  const [cells,setCells] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [cellSearch,setCellSearch] = useState("");
  const [form,setForm] = useState(SAMPLE);
  const [prediction,setPrediction] = useState(null);
  const [predicting,setPredicting] = useState(false);
  const [predictError,setPredictError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [o,m,c] = await Promise.all([api("/api/lte/overview"),api("/api/lte/models"),api("/api/lte/cells")]);
      setOverview(o); setModels(m); setCells(Array.isArray(c) ? c : []);
    } catch(e) {
      setError(`Unable to load LTE data from ${API}. ${e.message}. Make sure the FastAPI backend is running.`);
    } finally { setLoading(false); }
  },[]);
  useEffect(()=>{load();},[load]);

  const modelRows = useMemo(()=>{
    const r=models?.results || {};
    return Array.isArray(r) ? r : Object.entries(r).map(([name,v])=>({name,...v}));
  },[models]);
  const filteredCells = useMemo(()=>cells.filter(c=>String(c.CellName).toLowerCase().includes(cellSearch.toLowerCase())),[cells,cellSearch]);
  const distribution = overview ? [
    {name:"Normal",value:overview.normal_records || 0,color:"#37c99a"},
    {name:"Unusual",value:overview.unusual_records || 0,color:"#f2a451"}
  ] : [];

  async function predict(e) {
    e.preventDefault(); setPredicting(true); setPrediction(null); setPredictError("");
    try {
      const body={...form};
      FIELDS.forEach(([key])=>body[key]=Number(form[key]));
      body.maxUE_UL_DL=Number(form.maxUE_UL_DL);
      const r=await fetch(`${API}/api/lte/predict`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!r.ok) throw new Error(`${r.status}: ${await r.text()}`);
      setPrediction(await r.json());
    } catch(err) { setPredictError(err.message); }
    finally { setPredicting(false); }
  }

  const nav=[["Overview",LayoutDashboard],["Cell Analytics",RadioTower],["Model Intelligence",BrainCircuit],["Anomaly Detection",ScanSearch],["Incident Intelligence",Sparkles]];
  if(loading && !overview) return <div className="loading"><span className="spinner"/> Loading LTE intelligence…</div>;

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Activity size={21}/></div><div><b>TelecomOps <span>AI</span></b><small>NETWORK INTELLIGENCE</small></div></div>
      <div className="workspace"><i/> HISTORICAL LTE DATASET</div>
      <div className="nav-label">ANALYTICS</div>
      {nav.map(([name,Icon])=><button key={name} className={`nav-item ${tab===name?"active":""}`} onClick={()=>setTab(name)}><Icon size={17}/>{name}{tab===name&&<ChevronRight className="nav-arrow" size={14}/>}</button>)}
      <div className="sidebar-bottom"><div className="side-db"><Database size={16}/></div><div><b>Research workspace</b><small>Kaggle LTE dataset</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="data-pill"><i/> HISTORICAL DATA</span><button className="icon-btn" onClick={load} title="Refresh"><RefreshCw size={16}/></button></div></header>
      <div className="content">
        {error&&<div className="error"><AlertTriangle size={17}/>{error}</div>}
        <div className="page-heading"><div><div className="eyebrow">TELECOM NETWORK ANALYTICS <span>•</span> LTE ANOMALY DETECTION</div><h1>{tab==="Overview"?"Network overview":tab}</h1><p>Explore historical LTE measurements, model performance and unusual network behaviour.</p></div><button className="refresh" onClick={load}><RefreshCw size={15}/> Refresh data</button></div>

        {tab==="Overview"&&overview&&<>
          <div className="notice"><Database size={15}/><span><b>Historical research dataset</b> — this dashboard does not represent live network telemetry.</span></div>
          <div className="stat-grid">
            <Card icon={Database} label="Total measurements" value={fmt(overview.total_records)} note="Historical LTE records"/>
            <Card icon={ShieldCheck} label="Normal measurements" value={fmt(overview.normal_records)} note={`${percent(overview.normal_percentage)} of dataset`} tone="green"/>
            <Card icon={AlertTriangle} label="Unusual measurements" value={fmt(overview.unusual_records)} note={`${percent(overview.unusual_percentage)} of dataset`} tone="orange"/>
            <Card icon={RadioTower} label="LTE cells" value={fmt(overview.total_cells)} note="Distinct cell identifiers" tone="purple"/>
          </div>
          <div className="two-col">
            <Panel title="Measurement classification" subtitle="Distribution of labelled LTE records">
              <div className="distribution"><div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="88%" paddingAngle={3} stroke="none">{distribution.map(x=><Cell key={x.name} fill={x.color}/>)}</Pie><Tooltip formatter={v=>fmt(v)}/></PieChart></ResponsiveContainer><div className="donut-center"><b>{percent(overview.unusual_percentage)}</b><small>UNUSUAL</small></div></div><div className="legend">{distribution.map(x=><div key={x.name}><i style={{background:x.color}}/><span><b>{x.name}</b><small>{fmt(x.value)} records</small></span><strong>{percent(x.value/Math.max(1,overview.total_records)*100)}</strong></div>)}</div></div>
            </Panel>
            <Panel title="Model snapshot" subtitle="Best supervised model in the benchmark">
              <div className="model-box"><div className="model-orb"><BrainCircuit size={21}/></div><div><small>SELECTED MODEL</small><h2>{models?.best_model||"—"}</h2></div></div>
              <div className="score-line"><span>F1 score</span><b>{(Number(models?.best_f1_score||0)*100).toFixed(2)}%</b></div><div className="score-track"><i style={{width:`${Number(models?.best_f1_score||0)*100}%`}}/></div>
              <p className="muted">Initial stratified random holdout benchmark. Performance on future time periods or unseen cells has not yet been established.</p><button className="text-link" onClick={()=>setTab("Model Intelligence")}>Explore model comparison <ChevronRight size={14}/></button>
            </Panel>
          </div>
          <Panel title="Cell-level unusual activity" subtitle="Cells with the highest unusual-measurement rate"><CellBars cells={[...cells].sort((a,b)=>b.unusual_percentage-a.unusual_percentage).slice(0,8)}/><button className="text-link" onClick={()=>setTab("Cell Analytics")}>View all cell analytics <ChevronRight size={14}/></button></Panel>
        </>}

        {tab==="Cell Analytics"&&<>
          <div className="stat-grid compact"><Card icon={RadioTower} label="Cells analysed" value={fmt(cells.length)} note="Unique LTE cells" tone="purple"/><Card icon={AlertTriangle} label="Unusual records" value={fmt(overview?.unusual_records)} note="Across all cells" tone="orange"/><Card icon={Activity} label="Dataset size" value={fmt(overview?.total_records)} note="Historical observations"/><Card icon={Gauge} label="Unusual share" value={percent(overview?.unusual_percentage)} note="Overall labelled rate" tone="green"/></div>
          <Panel title="Cell performance table" subtitle="Record counts and unusual activity by cell" action={<input className="search" placeholder="Search cell…" value={cellSearch} onChange={e=>setCellSearch(e.target.value)}/>}/>
          <div className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>CELL</th><th>TOTAL RECORDS</th><th>NORMAL</th><th>UNUSUAL</th><th>UNUSUAL RATE</th></tr></thead><tbody>{filteredCells.map(c=><tr key={c.CellName}><td className="mono">{c.CellName}</td><td>{fmt(c.total_records)}</td><td>{fmt(c.normal_records)}</td><td>{fmt(c.unusual_records)}</td><td className="rate">{percent(c.unusual_percentage)}</td></tr>)}{!filteredCells.length&&<tr><td colSpan="5">No matching cells found.</td></tr>}</tbody></table></div></div>
        </>}

        {tab==="Model Intelligence"&&<>
          <div className="notice"><BrainCircuit size={15}/><span>Models were evaluated on a stratified random holdout split. This is an initial benchmark, not time-based or unseen-cell validation.</span></div>
          <div className="stat-grid compact"><Card icon={BrainCircuit} label="Best supervised model" value={models?.best_model||"—"} note="Selected by F1 score" tone="purple"/><Card icon={Gauge} label="Best F1 score" value={`${(Number(models?.best_f1_score||0)*100).toFixed(2)}%`} note="Random holdout benchmark" tone="green"/><Card icon={BarChart3} label="Models compared" value={fmt(modelRows.length)} note="Supervised and unsupervised"/><Card icon={Database} label="Evaluation records" value={fmt(overview?.total_records)} note="Labelled LTE dataset"/></div>
          <Panel title="Model comparison" subtitle="Accuracy, precision, recall and F1 score"><div className="table-wrap"><table><thead><tr><th>MODEL</th><th>ACCURACY</th><th>PRECISION</th><th>RECALL</th><th>F1 SCORE</th></tr></thead><tbody>{modelRows.map((m,i)=><tr key={m.name||i}><td><b>{titleCase(m.name)}</b>{m.name===models?.best_model&&<span className="best-tag">BEST</span>}</td><td>{percent(Number(m.accuracy||0)*100)}</td><td>{percent(Number(m.precision||0)*100)}</td><td>{percent(Number(m.recall||0)*100)}</td><td className="rate">{percent(Number(m.f1||0)*100)}</td></tr>)}{!modelRows.length&&<tr><td colSpan="5">Model metrics are not available.</td></tr>}</tbody></table></div></Panel>
          <Panel title="F1 score comparison" subtitle="Higher is better on this evaluation split"><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={modelRows.map(m=>({name:titleCase(m.name),f1:Number(m.f1||0)*100}))} margin={{top:10,right:18,left:0,bottom:5}}><CartesianGrid strokeDasharray="3 3" stroke="#26344c"/><XAxis dataKey="name" tick={{fill:"#91a0b8",fontSize:10}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:"#71819b",fontSize:10}} axisLine={false} tickLine={false}/><Tooltip formatter={v=>`${Number(v).toFixed(2)}%`}/><Bar dataKey="f1" fill="#7197ff" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></Panel>
        </>}

        {tab==="Anomaly Detection"&&<>
          <div className="notice"><ScanSearch size={15}/><span>Enter one LTE measurement using the 11 KPI features. The trained model classifies it as normal or unusual.</span></div>
          <div className="two-col prediction-grid">
            <Panel title="LTE KPI input" subtitle="Enter non-negative values for a single measurement">
              <form onSubmit={predict}><div className="fields">{FIELDS.map(([key,label])=><label key={key}>{label}<input type="number" min="0" step="any" required value={form[key]} onChange={e=>setForm(old=>({...old,[key]:e.target.value}))}/></label>)}</div><div className="form-actions"><button type="button" className="secondary" onClick={()=>{setForm(SAMPLE);setPrediction(null);setPredictError("");}}>Reset sample</button><button className="primary" disabled={predicting}>{predicting?"Analysing…":<><ScanSearch size={15}/> Detect anomaly</>}</button></div></form>
              {predictError&&<div className="error inline-error">{predictError}</div>}
            </Panel>
            <Panel title="Prediction result" subtitle="Model output for submitted KPI values">
              {!prediction?<Empty><ScanSearch size={25}/><b>Awaiting measurement</b><span>Submit the KPI form to see the classification and probability estimate.</span></Empty>:<div className="result"><div className={`result-status ${prediction.prediction===1?"unusual":"normal"}`}>{prediction.prediction===1?<AlertTriangle size={23}/>:<CheckCircle2 size={23}/>}<div><small>MODEL CLASSIFICATION</small><h2>{prediction.classification}</h2></div></div><div className="score-line"><span>Unusual probability estimate</span><b>{prediction.unusual_probability==null?"Unavailable":percent(prediction.unusual_probability*100)}</b></div>{prediction.unusual_probability!=null&&<div className="score-track"><i className={prediction.prediction===1?"orange-fill":""} style={{width:`${Math.min(100,prediction.unusual_probability*100)}%`}}/></div>}<div className="result-detail"><span>Model</span><b>{prediction.model}</b></div><p className="muted">{prediction.explanation}</p><p className="disclaimer">{prediction.disclaimer} Probability is a model estimate, not calibrated certainty.</p></div>}
            </Panel>
          </div>
        </>}

        {tab==="Incident Intelligence"&&<>
          <div className="notice"><Sparkles size={15}/><span>Investigation guidance is decision support, not a verified network root-cause diagnosis.</span></div>
          <Panel title="LTE anomaly investigation workflow" subtitle="Suggested checks when a measurement is classified as unusual">
            <div className="steps">{[
              ["01","Validate the measurement","Confirm the cell identifier, timestamp and KPI units. Check for missing, duplicated or malformed records."],
              ["02","Review radio resource usage","Compare uplink and downlink PRB utilisation against the cell's historical baseline."],
              ["03","Inspect throughput and user load","Compare mean and maximum throughput with connected-user counts to identify possible congestion patterns."],
              ["04","Correlate neighbouring cells","Check whether unusual behaviour is isolated or appears across cells in the same area and time window."],
              ["05","Document findings","Record evidence, model limitations and follow-up checks before escalating."]
            ].map(([n,t,d])=><div className="step" key={n}><b className="step-no">{n}</b><div><strong>{t}</strong><p>{d}</p></div><CheckCircle2 size={17}/></div>)}</div>
          </Panel>
        </>}
      </div>
      <footer>TelecomOps AI <span>•</span> LTE anomaly detection portfolio MVP <span>•</span> Historical research data, not live telemetry</footer>
    </main>
  </div>;
}
function CellBars({cells}) {
  if(!cells.length)return <Empty>Cell statistics are not available.</Empty>;
  const max=Math.max(...cells.map(c=>Number(c.unusual_percentage||0)),1);
  return <div className="cell-bars">{cells.map(c=><div className="cell-bar" key={c.CellName}><span>{c.CellName}</span><div><i style={{width:`${Number(c.unusual_percentage||0)/max*100}%`}}/></div><b>{percent(c.unusual_percentage)}</b></div>)}</div>;
}
