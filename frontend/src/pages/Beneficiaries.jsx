import CrudPage from '../CrudPage';
export default function Beneficiaries() {
  return (
    <CrudPage title="Beneficiaries" endpoint="/beneficiaries" idKey="beneficiary_id"
      manageRoles={['Administrator', 'Data Entry']} deactivate
      fields={[
        { key: 'full_name', label: 'Full name', required: true },
        { key: 'phone', label: 'Phone' },
        { key: 'city', label: 'City' },
        { key: 'category', label: 'Category' },
        { key: 'registered_date', label: 'Registered', type: 'date' },
        { key: 'need_description', label: 'Need description', type: 'textarea' },
      ]} />
  );
}
