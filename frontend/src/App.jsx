import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, Bell, CheckCircle2, ChevronDown, CircleHelp, Cpu, Database, Gauge, LayoutDashboard, Network, Search, Server, ShieldCheck, Sparkles, TerminalSquare, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const fmt = n => new Intl.NumberFormat().format(n ?? 0);

function App() {
  const [overview,setOverview] = useState(null), [incidents,setIncidents] = useState([]), [metrics,setMetrics] = useState([]);
  const [servers,setServers] = useState([]), [filter,setFilter] = useState('ALL'), [selected,setSelected] = useState(null);
  const [assistant,setAssistant] = useState(null), [tab,setTab] = useState('Overview'), [loading,setLoading] = useState(true), [error,setError] = useState('');
  const load = async () => {
    try {
      const [o,i,m,s] = await Promise.all(['/api/overview','/api/incidents','/api/metrics?limit=180','/api/servers'].map(p=>fetch(API+p).then(r=>{if(!r.ok) throw new Error('API request failed'); return r.json();})));
      setOverview(o); setIncidents(i); setMetrics(m); setServers(s); setError('');
      if (!selected && i.length) setSelected(i[0].server_id);
    } catch(e) { setError(`Could not reach the API at ${API}. Start the backend or configure VITE_API_URL.`); }
    finally { setLoading(false); }
  };
  useEffect(()=>{load(); const t=setInterval(load,30000); return ()=>clearInterval(t);},[]);
  useEffect(()=>{if(selected) fetch(`${API}/api/assistant/${selected}`).then(r=>r.json()).then(setAssistant).catch(()=>setAssistant(null));},[selected]);
  const appMetrics = useMemo(()=>metrics.filter(x=>filter==='ALL'||x.application===filter),[metrics,filter]);
  const chartData = useMemo(()=>{
    const map={}; appMetrics.slice(-120).forEach(x=>{const key=new Date(x.timestamp).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}); map[key]=(map[key]||0)+x.cpu;});
    return Object.entries(map).map(([time,cpu])=>({time,cpu:Math.round(cpu/Math.max(1,appMetrics.filter(x=>new Date(x.timestamp).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})===time).length)*10)/10}));
  },[appMetrics]);
  const visibleServers=servers.filter(s=>filter==='ALL'||s.application===filter);
  const activeIncident=incidents.find(x=>x.server_id===selected);
  if(loading) return <div className="loading"><div className="loader"/>Loading synthetic network telemetry…</div>;
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><Network size={21}/></div><div><b>TelecomOps<span>AI</span></b><small>NETWORK INTELLIGENCE</small></div></div>
      <div className="workspace"><span className="live-dot"/> DEMO ENVIRONMENT <ChevronDown size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      {['Overview','Incidents','Infrastructure','Log Intelligence'].map((x,i)=><button className={`nav-item ${tab===x?'active':''}`} onClick={()=>setTab(x)} key={x}>{[<LayoutDashboard/>,<AlertTriangle/>,<Server/>,<TerminalSquare/>][i]}{x}{x==='Incidents'&&<em>{incidents.length}</em>}</button>)}
      <div className="nav-label">SYSTEM</div>
      <button className="nav-item" onClick={()=>setTab('AI Assistant')}><Sparkles/>AI Assistant</button>
      <div className="sidebar-bottom"><div className="avatar">TA</div><div><b>Demo Operator</b><small>Read-only workspace</small></div><CircleHelp size={17}/></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="env-pill"><span className="live-dot"/> Synthetic data</span><button className="icon-btn"><Bell size={18}/></button><div className="avatar small">TA</div></div></header>
      {error&&<div className="error-banner">{error}</div>}
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow">OPERATIONS CENTER <span>•</span> LIVE SIMULATION</div><h1>{tab==='Overview'?'Network overview':tab}</h1><p>Monitor synthetic telecom infrastructure, detect anomalies and investigate operational signals.</p></div><button className="refresh" onClick={()=>{setLoading(true);load();}}><Activity size={16}/> Refresh data</button></div>
        {tab==='Overview'&&<>
          <div className="stat-grid">
            <Stat icon={<Network/>} label="Applications" value={overview?.applications} note="Across simulated services" color="blue"/>
            <Stat icon={<Server/>} label="Monitored servers" value={overview?.servers} note="Production and DR nodes" color="purple"/>
            <Stat icon={<ShieldCheck/>} label="Healthy servers" value={overview?.healthy} note="Latest status snapshot" color="green"/>
            <Stat icon={<AlertTriangle/>} label="Detected anomalies" value={overview?.anomalies} note={`${overview?.critical||0} critical · ML flagged`} color="orange"/>
          </div>
          <div className="grid-main">
            <section className="panel chart-panel"><div className="panel-head"><div><h3>Infrastructure performance</h3><p>Average CPU utilization · recent telemetry window</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="ALL">All applications</option>{overview?.application_list.map(a=><option key={a.code} value={a.code}>{a.code}</option>)}</select></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="cpuFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5b8cff" stopOpacity={.3}/><stop offset="95%" stopColor="#5b8cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#202a40"/><XAxis dataKey="time" tick={{fill:'#75829a',fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:'#75829a',fontSize:11}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#111a2c',border:'1px solid #283650',borderRadius:10,color:'#fff'}}/><Area type="monotone" dataKey="cpu" stroke="#6c9aff" strokeWidth={2.5} fill="url(#cpuFill)" /></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-blue"/> Average CPU</span><span>24-hour simulated window</span></div></section>
            <section className="panel health-panel"><div className="panel-head"><div><h3>Application health</h3><p>Service inventory overview</p></div><span className="subtle-link">View all <ArrowUpRight size={13}/></span></div>{overview?.application_list.map(a=><div className="app-row" key={a.code}><div className="app-mark">{a.code.slice(0,2)}</div><div className="app-info"><b>{a.name}</b><small>{a.code} · {a.category}</small></div><div className="app-count">{a.servers} nodes</div><span className="status-dot"/></div>)}</section>
          </div>
          <div className="lower-grid">
            <section className="panel"><div className="panel-head"><div><h3>Recent incidents</h3><p>ML-detected deviations requiring review</p></div><button className="text-btn" onClick={()=>setTab('Incidents')}>View incidents <ArrowUpRight size={14}/></button></div><IncidentTable incidents={incidents.slice(0,5)} onSelect={id=>{setSelected(id);setTab('AI Assistant');}}/></section>
            <section className="panel ai-card"><div className="ai-orb"><Sparkles size={22}/></div><div className="eyebrow">AI-ASSISTED OPERATIONS</div><h3>Turn signals into next steps.</h3><p>Explore evidence-backed investigation suggestions for detected anomalies.</p><button className="primary-btn" onClick={()=>{setSelected(incidents[0]?.server_id||'IUM-001');setTab('AI Assistant');}}>Open investigation assistant <ArrowUpRight size={15}/></button><small>Demo guidance · synthetic telemetry only</small></section>
          </div>
        </>}
        {tab==='Incidents'&&<section className="panel"><div className="panel-head"><div><h3>Incident queue</h3><p>{incidents.length} anomalies detected in the synthetic dataset</p></div></div><IncidentTable incidents={incidents} onSelect={id=>{setSelected(id);setTab('AI Assistant');}}/></section>}
        {tab==='Infrastructure'&&<section className="panel"><div className="panel-head"><div><h3>Server inventory</h3><p>{visibleServers.length} synthetic nodes · no real infrastructure connections</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="ALL">All applications</option>{overview?.application_list.map(a=><option key={a.code} value={a.code}>{a.code}</option>)}</select></div><div className="table-wrap"><table><thead><tr><th>SERVER</th><th>APPLICATION</th><th>ROLE</th><th>ENVIRONMENT</th><th>REGION</th><th>STATUS</th></tr></thead><tbody>{visibleServers.map(s=><tr key={s.id}><td className="mono">{s.id}</td><td>{s.application}</td><td>{s.role}</td><td>{s.environment}</td><td>{s.region}</td><td><span className="status-chip"><i/>Healthy</span></td></tr>)}</tbody></table></div></section>}
        {tab==='Log Intelligence'&&<section className="panel log-panel"><div className="panel-head"><div><h3>Log intelligence</h3><p>Illustrative synthetic event stream</p></div><span className="env-pill">SIMULATED</span></div>{metrics.filter(x=>x.anomaly).slice(0,10).map((x,i)=><div className="log-line" key={i}><span className="log-time">{new Date(x.timestamp).toLocaleTimeString()}</span><span className={x.severity==='Critical'?'log-error':'log-warn'}>{x.severity.toUpperCase()}</span><code>{x.server_id} · CPU {x.cpu}% · latency {x.latency_ms}ms · files/hr {x.files_per_hour}</code></div>)}</section>}
        {tab==='AI Assistant'&&<div className="assistant-layout"><section className="panel assistant-panel"><div className="panel-head"><div><h3><Sparkles size={17}/> Investigation assistant</h3><p>Evidence-based suggestions generated from synthetic metrics</p></div><span className="env-pill">DEMO AI</span></div><div className="assistant-intro"><div className="ai-orb"><Sparkles/></div><div><b>Operational investigation brief</b><p>Select an affected server to review its latest metrics and recommended checks.</p></div></div><div className="server-picker"><label>SELECT SERVER</label><select value={selected||''} onChange={e=>setSelected(e.target.value)}>{(incidents.length?incidents.map(x=>x.server_id):servers.slice(0,10).map(x=>x.id)).map(id=><option key={id} value={id}>{id}</option>)}</select></div>{assistant?<><div className="brief-box"><div className="eyebrow">SUMMARY</div>{assistant.summary}</div><div className="eyebrow checks-label">SUGGESTED INVESTIGATION CHECKS</div>{assistant.checks?.map((c,i)=><div className="check-row" key={i}><CheckCircle2 size={17}/>{c}</div>)}<div className="disclaimer">{assistant.disclaimer}</div></>:<p>Loading investigation…</p>}</section><section className="panel evidence-panel"><div className="panel-head"><div><h3>Supporting evidence</h3><p>Latest observed metric values</p></div></div>{activeIncident?<><Metric label="CPU utilization" value={`${activeIncident.metrics.cpu}%`}/><Metric label="Memory utilization" value={`${activeIncident.metrics.memory}%`}/><Metric label="Response latency" value={`${activeIncident.metrics.latency_ms} ms`}/><Metric label="Files generated / hour" value={activeIncident.metrics.files_per_hour}/><div className={`severity-box ${activeIncident.severity.toLowerCase()}`}>{activeIncident.severity} severity</div></>:<p className="muted">No incident selected. Choose a server to inspect.</p>}</section></div>}
      </div>
      <footer>TelecomOps AI <span>•</span> Portfolio MVP <span>•</span> Synthetic data only</footer>
    </main>
  </div>;
}
function Stat({icon,label,value,note,color}){return <div className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{fmt(value)}</div><div className="stat-note">{note}</div></div>}
function IncidentTable({incidents,onSelect}){return <div className="table-wrap"><table><thead><tr><th>INCIDENT</th><th>SERVER</th><th>SEVERITY</th><th>OBSERVATION</th><th></th></tr></thead><tbody>{incidents.map(x=><tr key={x.id}><td className="mono">{x.id}</td><td className="mono">{x.server_id}</td><td><span className={`severity ${x.severity.toLowerCase()}`}>{x.severity}</span></td><td>{x.evidence.join(' · ')||x.title}</td><td><button className="view-btn" onClick={()=>onSelect(x.server_id)}>Investigate <ArrowUpRight size={13}/></button></td></tr>)}{!incidents.length&&<tr><td colSpan="5">No incidents detected.</td></tr>}</tbody></table></div>}
function Metric({label,value}){return <div className="metric-row"><span>{label}</span><b>{value}</b></div>}
export default App;
