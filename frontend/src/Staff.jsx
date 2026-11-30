import { api } from '../api';
import CrudPage from '../CrudPage';
export default function Staff() {
  return (
    <CrudPage title="Staff" endpoint="/staff" idKey="staff_id"
      manageRoles={['Administrator']} canDelete hide={['password_hash']}
      hint="You cannot delete yourself or the last Administrator."
      actions={[{
        label: 'Reset password',
        run: async (r, setError) => {
          const password = window.prompt(`New password for ${r.username}:`);
          if (!password) return;
          try {
            await api(`/staff/${r.staff_id}/password`, { method: 'PATCH', body: JSON.stringify({ password }) });
            window.alert('Password updated');
          } catch (e) { setError(e.message); }
        },
      }]}
      fields={[
        { key: 'full_name', label: 'Full name', required: true },
        { key: 'role', label: 'Role', required: true, default: 'Data Entry', choices: ['Administrator', 'Coordinator', 'Data Entry'] },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'hire_date', label: 'Hire date', type: 'date' },
        { key: 'username', label: 'Username', required: true },
        { key: 'password', label: 'Password', type: 'password', required: true, createOnly: true },
      ]} />
  );
}
