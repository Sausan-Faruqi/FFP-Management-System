import CrudPage from '../CrudPage';
export default function Assignments() {
  return (
    <CrudPage title="Volunteer Assignments" endpoint="/assignments" idKey="assignment_id"
      manageRoles={['Administrator', 'Coordinator']} canDelete
      hint="Only Active volunteers and Planned/Ongoing campaigns can be assigned. A volunteer can join a campaign once."
      fields={[
        { key: 'volunteer_id', label: 'Volunteer', required: true, createOnly: true,
          options: { url: '/volunteers', value: 'volunteer_id', label: (r) => r.full_name, filter: (r) => r.status === 'Active' } },
        { key: 'campaign_id', label: 'Campaign', required: true, createOnly: true,
          options: { url: '/campaigns', value: 'campaign_id', label: (r) => r.campaign_name, filter: (r) => ['Planned', 'Ongoing'].includes(r.status) } },
        { key: 'role_in_campaign', label: 'Role in campaign' },
        { key: 'assigned_date', label: 'Assigned date', type: 'date' },
        { key: 'hours_contributed', label: 'Hours', type: 'number', default: 0 },
      ]} />
  );
}
