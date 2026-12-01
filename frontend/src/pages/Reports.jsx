import { useEffect, useState } from 'react';
import { api } from '../api';
import { list } from '../CrudPage';

export default function Reports() {
  const [tab, setTab] = useState('campaigns');
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    setError(''); setRows([]);
    api(`/reports/${tab}`).then((d) => setRows(list(d))).catch((e) => setError(e.message));
  }, [tab]);
  const cols = rows.length ? Object.keys(rows[0]) : [];
  return (
    <>
      <h2>Reports</h2>
      <div className="row" style={{ marginBottom: 12 }}>
        {['campaigns', 'donations', 'volunteers'].map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ opacity: tab === t ? 1 : 0.6 }}>{t}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="scroll">
        <table>
          <thead><tr>{cols.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c] ?? '').replace(/^(\d{4}-\d\d-\d\d)T.*/, '$1')}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
