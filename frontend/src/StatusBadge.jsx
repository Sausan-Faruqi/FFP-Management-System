export default function StatusBadge({ value }) {
  const tone = { Active:'positive', Ongoing:'positive', Completed:'complete', Planned:'planned', Inactive:'neutral', Cancelled:'negative' }[value];
  return tone ? <span className={`status-badge status-${tone}`}><span aria-hidden="true" className="status-dot"/>{value}</span> : value;
}
