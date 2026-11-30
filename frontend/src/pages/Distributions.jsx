import CrudPage from '../CrudPage';
export default function Distributions() {
  return (
    <CrudPage title="Distributions" endpoint="/distributions" idKey="distribution_id"
      manageRoles={['Administrator', 'Data Entry']}
      hint="Fill the amount (monetary) OR the item description (in-kind), not both. Over-distribution is rejected by the database. Distributions cannot be deleted."
      fields={[
        { key: 'donation_id', label: 'Donation', required: true, createOnly: true,
          options: { url: '/donations', value: 'donation_id',
            label: (r) => `#${r.donation_id} ${r.donation_type} ${r.amount ?? r.item_description ?? ''}` } },
        { key: 'beneficiary_id', label: 'Beneficiary', required: true, createOnly: true,
          options: { url: '/beneficiaries', value: 'beneficiary_id', label: (r) => r.full_name, filter: (r) => r.status === 'Active' } },
        { key: 'distribution_date', label: 'Date', type: 'date' },
        { key: 'amount_distributed', label: 'Amount distributed', type: 'number' },
        { key: 'item_description', label: 'Item description' },
        { key: 'remarks', label: 'Remarks', type: 'textarea' },
      ]} />
  );
}
