import { useEffect, useState } from 'react';
import { api } from '../api';

const money = (k) => /received|distributed|budget|amount/.test(k);
const pretty = (k, v) =>
  money(k) ? 'Rs ' + Number(v).toLocaleString() : Number(v).toLocaleString();

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Ask the backend for the latest numbers.
  function load() {
    setError('');
    api('/dashboard').then(setData).catch((e) => setError(e.message));
  }

  useEffect(() => {
    load();                                  // when the page opens
    const timer = setInterval(load, 10000);  // then every 10 seconds
    window.addEventListener('focus', load);  // and when you switch back to this tab
    return () => {                           // clean up when you leave the page
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, []);

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>Dashboard {data && <small className="muted">({data.role})</small>}</h2>
        <button onClick={load}>Refresh</button>
      </div>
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
