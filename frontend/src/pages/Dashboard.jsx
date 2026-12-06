import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import './dashboard-premium.css';
const icons={active_volunteers:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4',ongoing_campaigns:'M4 22V3 M4 4h15l-3 5 3 5H4',active_beneficiaries:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5z',total_hours:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2'};
function MetricIcon({name}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;}

const labels = { active_volunteers:'Active volunteers', ongoing_campaigns:'Ongoing campaigns', planned_campaigns:'Planned campaigns', active_beneficiaries:'Active beneficiaries', total_donations:'Total donations', monetary_received:'Monetary received', monetary_distributed:'Monetary distributed', total_distributions:'Total distributions', total_hours:'Total hours', staff_count:'Staff count', total_assignments:'Total assignments', my_donations:'My donations' };
const primary = ['active_volunteers','ongoing_campaigns','active_beneficiaries','total_hours'];
const currency = v => 'Rs ' + Number(v).toLocaleString();
export default function Dashboard() {
  const {user}=useAuth();
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  function load() { setError(''); api('/dashboard').then(setData).catch(e=>setError(e.message)); }
  useEffect(()=>{ load(); const timer=setInterval(load,10000); window.addEventListener('focus',load); return ()=>{clearInterval(timer);window.removeEventListener('focus',load);}; },[]);
  const stats=data?.stats || {};
  const has=k=>Object.prototype.hasOwnProperty.call(stats,k);
  const financial=has('monetary_received') && has('monetary_distributed');
  const received=Number(stats.monetary_received), distributed=Number(stats.monetary_distributed);
  const percent=received>0 ? distributed/received*100 : 0;
  const ring=Math.max(0,Math.min(100,percent));
  const keys=Object.keys(stats);
  const top=primary.filter(has);
  const rest=keys.filter(k=>!top.includes(k) && !(financial && ['monetary_received','monetary_distributed'].includes(k)));
  return <div className="premium-dashboard">
    <div className="row dashboard-intro" style={{justifyContent:'space-between'}}><div><h2>Dashboard {data && <small className="muted">({data.role})</small>}</h2><div className="muted">Monitor your organization's activities and impact.</div></div><button onClick={load}>Refresh</button></div>
    <section className="dash-welcome"><div className="dash-welcome-copy"><span className="eyebrow">PURPOSE IN EVERY ACTION</span><h2>Welcome back, {user?.full_name?.split(' ')[0] || 'team'}.</h2><p>Every contribution brings us closer to a better Pakistan.</p><strong>You Donate, We Serve.</strong></div><svg className="dash-leaves" viewBox="0 0 320 180" aria-hidden="true"><g transform="translate(160 180)">{[-65,-32,0,32,65].map((a,i)=><ellipse key={a} cx="0" cy="-85" rx="22" ry="76" transform={`rotate(${a})`} fill={i%2?'#ffad8e':'#65c5b4'}/>)}</g><path d="M160 180V42" stroke="#d4eae5" strokeWidth="2"/></svg></section>
    {error && <p className="error">{error}</p>}
    {!data && !error && <p className="muted">Loading dashboard…</p>}
    {data && <><h3 className="dashboard-section">Operations overview</h3><div className="cards dashboard-cards">{top.map(k=><div className="card" key={k}><div className="metric-top"><small>{labels[k]}</small><span className="metric-icon"><MetricIcon name={k}/></span></div><h3>{Number(stats[k]).toLocaleString()}</h3></div>)}</div>
    <div className="dashboard-lower" style={!financial?{gridTemplateColumns:'1fr'}:undefined}>
      {financial && <section className="card"><h3>Donation utilization</h3><p className="muted">Monetary donations and distributions</p><div className="finance-body"><div className="finance-ring" role="img" aria-label={`${Math.round(percent)} percent distributed`} style={{background:`conic-gradient(var(--teal) ${ring}%, var(--sage) 0)`}}><div className="finance-ring-inner"><strong>{Math.round(percent)}%</strong><small className="muted">Distributed</small></div></div><div className="finance-values"><div><small className="muted">Total received</small><strong>{currency(received)}</strong></div><div><small className="muted">Distributed</small><strong>{currency(distributed)}</strong></div><div><small className="muted">Remaining</small><strong>{currency(received-distributed)}</strong></div></div></div></section>}
      <section className="card"><h3>Operational summary</h3>{rest.map(k=><div className="summary-line" key={k}><span>{labels[k] || k.replace(/_/g,' ')}</span><strong>{Number(stats[k]).toLocaleString()}</strong></div>)}</section>
    </div>{has('ongoing_campaigns') && has('planned_campaigns') && <section className="card campaign-activity"><h3>Campaign activity</h3><p className="muted">Ongoing and planned campaigns</p>{['ongoing_campaigns','planned_campaigns'].map((k,i)=>{const total=Number(stats.ongoing_campaigns)+Number(stats.planned_campaigns);return <div className="campaign-row" key={k}><span>{labels[k]}</span><div className="campaign-track"><div style={{width:`${total?Number(stats[k])/total*100:0}%`,background:i?'#ff895f':'#009688'}}/></div><strong>{Number(stats[k]).toLocaleString()}</strong></div>})}</section>}</>}
  </div>;
}
