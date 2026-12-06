import { columnLabel, displayValue } from "../display";
import StatusBadge from "../StatusBadge";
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
      <p className="module-description">Review campaign, donation and volunteer activity from the database.</p>
      <div className="row report-tabs" style={{ marginBottom: 12 }}>
        {['campaigns', 'donations', 'volunteers'].map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={tab === t ? "selected" : ""}>{t}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="scroll record-table">
        <table>
          <thead><tr>{cols.map((c) => <th key={c}>{columnLabel(c)}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{c === "status" ? <StatusBadge value={r[c]}/> : displayValue(c, r[c])}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
