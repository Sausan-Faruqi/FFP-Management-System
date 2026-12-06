// Display helpers: never use currency formatting in submitted form values.
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function columnLabel(key) {
  return key.split('_').map(w => w.toLowerCase() === 'id' ? 'ID' : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const moneyKeys = new Set(['budget', 'amount', 'amount_received', 'amount_distributed', 'amount_remaining', 'monetary_received', 'monetary_distributed', 'monetary_remaining', 'total_received', 'total_distributed', 'remaining_balance', 'distributed_amount', 'donation_amount', 'remaining_amount', 'received_amount', 'balance']);
export function displayValue(key, value) {
  if (value == null || value === '') return '—';
  if (moneyKeys.has(key) && Number.isFinite(Number(value))) {
    return 'Rs ' + Number(value).toLocaleString('en-PK', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  }
  return String(value).replace(/^(\d{4}-\d\d-\d\d)T.*/, '$1');
}
