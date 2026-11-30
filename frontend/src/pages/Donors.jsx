import CrudPage from '../CrudPage';
export default function Donors() {
  return (
    <CrudPage title="Donors" endpoint="/donors" idKey="donor_id"
      manageRoles={['Administrator', 'Data Entry']} canDelete
      hint="A donor with donations cannot be deleted."
      fields={[
        { key: 'donor_name', label: 'Donor name', required: true },
        { key: 'donor_type', label: 'Type', required: true, default: 'Individual', choices: ['Individual', 'Organization', 'Anonymous'] },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'city', label: 'City' },
      ]} />
  );
}
