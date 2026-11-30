import { api } from '../api';
import CrudPage from '../CrudPage';
export default function Donations() {
  return (
    <CrudPage title="Donations" endpoint="/donations" idKey="donation_id"
      manageRoles={['Administrator', 'Data Entry']}
      hint="Monetary needs an amount. In-kind needs an item description. Donations cannot be deleted. The recording staff member is set automatically."
      actions={[{
        label: 'Balance',
        run: async (r, setError) => {
          try { window.alert(JSON.stringify(await api(`/donations/${r.donation_id}/balance`), null, 2)); }
          catch (e) { setError(e.message); }
        },
      }]}
      fields={[
        { key: 'donor_id', label: 'Donor', required: true, createOnly: true,
          options: { url: '/donors', value: 'donor_id', label: (r) => r.donor_name } },
        { key: 'campaign_id', label: 'Campaign (optional)',
          options: { url: '/campaigns', value: 'campaign_id', label: (r) => r.campaign_name } },
        { key: 'donation_date', label: 'Date', type: 'date' },
        { key: 'donation_type', label: 'Type', required: true, createOnly: true, default: 'Monetary', choices: ['Monetary', 'In-kind'] },
        { key: 'amount', label: 'Amount', type: 'number', showIf: (f) => f.donation_type === 'Monetary' },
        { key: 'item_description', label: 'Item description', type: 'textarea', showIf: (f) => f.donation_type === 'In-kind' },
        { key: 'payment_method', label: 'Payment method' },
      ]} />
  );
}
