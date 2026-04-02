const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  awaiting_funding: 'bg-yellow-100 text-yellow-800',
  funded: 'bg-blue-100 text-blue-800',
  goods_shipped: 'bg-indigo-100 text-indigo-800',
  goods_received: 'bg-purple-100 text-purple-800',
  inspection_period: 'bg-orange-100 text-orange-800',
  approved: 'bg-teal-100 text-teal-800',
  releasing: 'bg-cyan-100 text-cyan-800',
  completed: 'bg-green-100 text-green-800',
  disputed: 'bg-red-100 text-red-800',
  refunded: 'bg-pink-100 text-pink-800',
  cancelled: 'bg-gray-100 text-gray-500',
  opened: 'bg-red-100 text-red-800',
  under_review: 'bg-yellow-100 text-yellow-800',
  evidence_requested: 'bg-orange-100 text-orange-800',
  mediation: 'bg-blue-100 text-blue-800',
  resolved_buyer: 'bg-green-100 text-green-800',
  resolved_seller: 'bg-green-100 text-green-800',
  resolved_split: 'bg-teal-100 text-teal-800',
  escalated: 'bg-red-100 text-red-800',
  closed: 'bg-gray-100 text-gray-500',
  pending: 'bg-yellow-100 text-yellow-800',
  verified: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] || 'bg-gray-100 text-gray-700';
  const label = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return <span className={`badge ${color}`}>{label}</span>;
}
