import CrudPage from '../CrudPage';
export default function Campaigns() {
  return (
    <CrudPage title="Campaigns" endpoint="/campaigns" idKey="campaign_id"
      manageRoles={['Administrator', 'Coordinator']} canDelete
      hint="Delete only works if nothing uses the campaign. Otherwise set the status to Cancelled."
      fields={[
        { key: 'campaign_name', label: 'Campaign name', required: true },
        { key: 'staff_id', label: 'Lead staff', required: true,
          options: { url: '/lookups/staff', value: 'staff_id', label: (r) => r.full_name } },
        { key: 'location', label: 'Location' },
        { key: 'start_date', label: 'Start date', type: 'date' },
        { key: 'end_date', label: 'End date', type: 'date' },
        { key: 'budget', label: 'Budget', type: 'number' },
        { key: 'status', label: 'Status', default: 'Planned', choices: ['Planned', 'Ongoing', 'Completed', 'Cancelled'] },
        { key: 'description', label: 'Description', type: 'textarea' },
      ]} />
  );
}
