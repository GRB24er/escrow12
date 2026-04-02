import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter } from 'lucide-react';
import api from '../../services/api';
import { Transaction, PaginatedResponse } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function TransactionListPage() {
  const [data, setData] = useState<PaginatedResponse<Transaction> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '10' });
        if (search) params.set('search', search);
        if (statusFilter) params.set('status', statusFilter);
        const { data: res } = await api.get(`/transactions?${params}`);
        setData(res.data);
      } catch {} finally { setLoading(false); }
    }
    load();
  }, [page, search, statusFilter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <Link to="/transactions/new" className="btn-primary flex items-center gap-2"><Plus size={18} /> New Transaction</Link>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-10" placeholder="Search transactions..."
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            {['draft','awaiting_funding','funded','goods_shipped','goods_received','inspection_period','approved','completed','disputed','refunded','cancelled'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Transaction</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Type</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Amount</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.data.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">No transactions found</td></tr>
                ) : data?.data.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link to={`/transactions/${txn.id}`} className="font-medium text-primary-600 hover:text-primary-700">{txn.title}</Link>
                      <p className="text-sm text-gray-500">{txn.transaction_number}</p>
                    </td>
                    <td className="px-6 py-4 capitalize text-sm">{txn.type.replace(/_/g, ' ')}</td>
                    <td className="px-6 py-4 font-semibold">${parseFloat(txn.amount).toLocaleString()} <span className="text-gray-400 font-normal text-sm">{txn.currency}</span></td>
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
