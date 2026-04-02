import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Transaction, PaginatedResponse } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminTransactionsPage() {
  const [data, setData] = useState<PaginatedResponse<Transaction> | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '15' });
        if (statusFilter) params.set('status', statusFilter);
        const { data: res } = await api.get(`/admin/transactions?${params}`);
        setData(res.data);
      } catch {} finally { setLoading(false); }
    }
    load();
  }, [page, statusFilter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">All Transactions</h1>
        <select className="input w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {['draft','awaiting_funding','funded','goods_shipped','goods_received','inspection_period','approved','completed','disputed','refunded','cancelled'].map(s => (
            <option key={s} value={s}>{s.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Transaction</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Buyer</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Seller</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Amount</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.data.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link to={`/transactions/${txn.id}`} className="font-medium text-primary-600 hover:text-primary-700">{txn.title}</Link>
                      <p className="text-xs text-gray-500">{txn.transaction_number}</p>
                    </td>
                    <td className="px-6 py-4 text-sm">{txn.buyer_email || '-'}</td>
                    <td className="px-6 py-4 text-sm">{txn.seller_email || '-'}</td>
                    <td className="px-6 py-4 font-semibold">${parseFloat(txn.amount).toLocaleString()}</td>
                    <td className="px-6 py-4"><StatusBadge status={txn.status} /></td>
                    <td className="px-6 py-4 text-sm text-gray-500">{new Date(txn.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data && <div className="px-6 py-4 border-t"><Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} /></div>}
        </div>
      )}
    </div>
  );
}
