import { localToday, columnLabel, displayValue } from "./display";
import StatusBadge from "./StatusBadge";
// Reusable CRUD page: table + add/edit form + deactivate/delete + extra buttons.
import { useEffect, useState } from 'react';
import { api } from './api';
import { useAuth } from './AuthContext';

// Accept either an array or {rows:[...]} / {data:[...]} from the backend.
export const list = (d) =>
  Array.isArray(d) ? d : d?.rows || d?.data || Object.values(d || {}).find(Array.isArray) || [];

const fmt = (v) =>
  v == null ? '' : typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? v.slice(0, 10) : String(v);
const today = localToday;
const moduleCopy = {
  Campaigns: ['campaign', 'Manage campaigns, budgets and assigned staff.'],
  Assignments: ['assignment', 'Manage volunteer assignments and participation hours.'],
  Donors: ['donor', 'Manage donor profiles and contact information.'],
  Donations: ['donation', 'Review monetary and in-kind contributions.'],
  Beneficiaries: ['beneficiary', 'Manage beneficiary profiles and eligibility.'],
  Distributions: ['distribution', 'Review aid distributed to beneficiaries.'],
  Staff: ['staff member', 'Manage staff records and access roles.'],
};

export default function CrudPage({
  title, endpoint, idKey, fields, manageRoles, canDelete = false,
  deactivate = false, hide = [], actions = [], hint = '',
}) {
  const [entity, description] = moduleCopy[title] || ["record", `Review records in ${title.toLowerCase()}.`];
  const { user } = useAuth();
  const canManage = manageRoles.includes(user.role);
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.type === 'date' ? today() : f.default ?? '']));

  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank());
  const [editingId, setEditingId] = useState(null);
  const [opts, setOpts] = useState({});
  const [error, setError] = useState('');

  async function load() {
    try { setRows(list(await api(endpoint))); } catch (e) { setError(e.message); }
  }

  useEffect(() => {
    load();
    if (!canManage) return;
    fields.forEach((f) => {
      if (!f.options) return;
      api(f.options.url)
        .then((d) => setOpts((o) => ({ ...o, [f.key]: list(d).filter(f.options.filter || (() => true)) })))
        .catch(() => {});
    });
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const visible = fields.filter((f) => (!f.createOnly || !editingId) && (!f.showIf || f.showIf(form)));

  async function save(e) {
    e.preventDefault();
    setError('');
    const body = {};
    visible.forEach((f) => { body[f.key] = form[f.key] === '' ? null : form[f.key]; });
    try {
      await api(editingId ? `${endpoint}/${editingId}` : endpoint, {
        method: editingId ? 'PUT' : 'POST', body: JSON.stringify(body),
      });
      setForm(blank()); setEditingId(null); load();
    } catch (err) { setError(err.message); } // trigger/constraint messages show here
  }

  function edit(row) {
    setEditingId(row[idKey]);
    setForm(Object.fromEntries(fields.map((f) => [f.key, fmt(row[f.key])])));
    window.scrollTo(0, 0);
  }

  async function call(method, url, confirmMsg) {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setError('');
    try { await api(url, { method }); load(); } catch (err) { setError(err.message); }
  }

  function input(f) {
    if (f.options) {
      return (
        <select value={form[f.key]} onChange={set(f.key)} required={f.required}>
          <option value="">-- {f.label} --</option>
          {(opts[f.key] || []).map((r) => (
            <option key={r[f.options.value]} value={r[f.options.value]}>{f.options.label(r)}</option>
          ))}
        </select>
      );
    }
    if (f.choices) {
      return (
        <select value={form[f.key]} onChange={set(f.key)} required={f.required}>
          <option value="">-- {f.label} --</option>
          {f.choices.map((c) => <option key={c}>{c}</option>)}
        </select>
      );
    }
    if (f.type === 'textarea')
      return <textarea placeholder={f.label} value={form[f.key]} onChange={set(f.key)} />;
    return (
      <input type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined}
        placeholder={f.label} title={f.label} value={form[f.key]}
        onChange={set(f.key)} required={f.required} />
    );
  }

  const cols = rows.length ? Object.keys(rows[0]).filter((k) => !hide.includes(k)) : [];

  return (
    <>
      <h2>{title}</h2>
      <p className="module-description">{description}</p>
      {error && <p className="error">{error}</p>}
      {canManage && (
        <form className="card grid record-form" onSubmit={save}>
          <h3 className="form-heading">{editingId ? `Edit ${entity}` : `Add ${entity}`}</h3>
          {visible.map((f) => <label key={f.key}>{f.label}{input(f)}</label>)}
          <div className="row">
            <button type="submit">{editingId ? `Update ${entity}` : `${title === 'Donations' || title === 'Distributions' ? 'Record' : 'Add'} ${entity}`}</button>
            {editingId && <button className="action-edit" type="button" onClick={() => { setEditingId(null); setForm(blank()); }}>Cancel</button>}
          </div>
          {hint && <p className="muted" style={{ gridColumn: '1 / -1' }}>{hint}</p>}
        </form>
      )}
      <div className="scroll record-table">
        <table>
          <thead>
            <tr>{cols.map((c) => <th key={c}>{columnLabel(c)}</th>)}{canManage && <th>Actions</th>}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[idKey]}>
                {cols.map((c) => <td key={c}>{c === "status" ? <StatusBadge value={r[c]}/> : displayValue(c, r[c])}</td>)}
                {canManage && (
                  <td className="row">
                    <button className="action-edit" onClick={() => edit(r)}>Edit</button>
                    {deactivate && r.status === 'Active' && (
                      <button className="action-danger" onClick={() => call('PATCH', `${endpoint}/${r[idKey]}/deactivate`, 'Set to Inactive?')}>Deactivate</button>
                    )}
                    {canDelete && (
                      <button className="action-danger" onClick={() => call('DELETE', `${endpoint}/${r[idKey]}`, 'Delete this record?')}>Delete</button>
                    )}
                    {actions.map((a) => (
                      <button key={a.label} onClick={() => a.run(r, setError, load)}>{a.label}</button>
                    ))}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="muted">No records.</p>}
      </div>
    </>
  );
}
