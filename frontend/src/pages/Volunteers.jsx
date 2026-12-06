import { localToday, displayValue } from "../display";
import StatusBadge from "../StatusBadge";
// Volunteers: list, add, edit, deactivate. Admin + Data Entry manage; Coordinator view only.
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const empty = () => ({ full_name: '', email: '', phone: '', city: '', region: '', join_date: localToday() });

export default function Volunteers() {
  const { user } = useAuth();
  const canManage = user.role === 'Administrator' || user.role === 'Data Entry';
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try { setRows(await api('/volunteers')); }
    catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) await api(`/volunteers/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
      else await api('/volunteers', { method: 'POST', body: JSON.stringify(form) });
      setForm(empty()); setEditingId(null); load();
    } catch (err) { setError(err.message); }   // shows trigger/constraint messages
  }

  function edit(v) {
    setEditingId(v.volunteer_id);
    setForm({
      full_name: v.full_name || '', email: v.email || '', phone: v.phone || '',
      city: v.city || '', region: v.region || '', join_date: (v.join_date || '').slice(0, 10),
    });
  }

  async function deactivate(id) {
    if (!window.confirm('Set this volunteer to Inactive?')) return;
    setError('');
    try { await api(`/volunteers/${id}/deactivate`, { method: 'PATCH' }); load(); }
    catch (err) { setError(err.message); }
  }

  return (
    <>
      <h2>Volunteers</h2>
      <p className="module-description">Manage volunteer profiles and participation eligibility.</p>
      {error && <p className="error">{error}</p>}

      {canManage && (
        <form className="card grid record-form" onSubmit={save}>
          <h3 className="form-heading">{editingId ? "Edit volunteer" : "Add volunteer"}</h3>
          <label>Full name<input placeholder="Full name" value={form.full_name} onChange={set('full_name')} required /></label>
          <label>Email<input placeholder="Email" value={form.email} onChange={set('email')} /></label>
          <label>Phone<input placeholder="Phone" value={form.phone} onChange={set('phone')} required /></label>
          <label>City<input placeholder="City" value={form.city} onChange={set('city')} /></label>
          <label>Region<input placeholder="Region" value={form.region} onChange={set('region')} /></label>
          <label>Join date<input type="date" value={form.join_date} onChange={set('join_date')} /></label>
          <button type="submit">{editingId ? 'Update' : 'Add'} volunteer</button>
          {editingId && <button className="action-edit" type="button" onClick={() => { setEditingId(null); setForm(empty()); }}>Cancel</button>}
        </form>
      )}

      <div className="scroll record-table"><table>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Phone</th><th>City</th><th>Region</th><th>Joined</th><th>Status</th>{canManage && <th>Actions</th>}</tr>
        </thead>
        <tbody>
          {rows.map((v) => (
            <tr key={v.volunteer_id}>
              <td>{v.volunteer_id}</td><td>{v.full_name}</td><td>{v.phone}</td>
              <td>{displayValue("city", v.city)}</td><td>{displayValue("region", v.region)}</td><td>{displayValue("join_date", v.join_date)}</td><td><StatusBadge value={v.status}/></td>
              {canManage && (
                <td>
                  <button className="action-edit" onClick={() => edit(v)}>Edit</button>{' '}
                  {v.status === 'Active' && <button className="action-danger" onClick={() => deactivate(v.volunteer_id)}>Deactivate</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>{!rows.length && <p className="muted">No records.</p>}</div>
    </>
  );
}
