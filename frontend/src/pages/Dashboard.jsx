import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  return (
    <>
      <h2>Dashboard</h2>
      {error && <p className="error">{error}</p>}
      <div className="cards">
        {data && Object.entries(data).map(([k, v]) => (
          <div className="card" key={k}>
            <small>{k.replace(/_/g, ' ')}</small>
            {typeof v === 'object' && v !== null ? <pre>{JSON.stringify(v, null, 1)}</pre> : <h3>{String(v)}</h3>}
          </div>
        ))}
      </div>
    </>
  );
}
