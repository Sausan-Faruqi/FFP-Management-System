import { useEffect, useState } from 'react';
import { api } from '../api';

const money = (k) => /received|distributed|budget|amount/.test(k);
const pretty = (k, v) =>
  money(k) ? 'Rs ' + Number(v).toLocaleString() : Number(v).toLocaleString();

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  return (
    <>
      <h2>Dashboard {data && <small className="muted">({data.role})</small>}</h2>
      {error && <p className="error">{error}</p>}
      <div className="cards">
        {data && Object.entries(data.stats || {}).map(([k, v]) => (
          <div className="card" key={k}>
            <small>{k.replace(/_/g, ' ')}</small>
            <h3>{pretty(k, v)}</h3>
          </div>
        ))}
      </div>
    </>
  );
}
