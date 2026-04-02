import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Dispute, PaginatedResponse } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function DisputeListPage() {
  const [data, setData] = useState<PaginatedResponse<Dispute> | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: '10' });
        if (statusFilter) params.set('status', statusFilter);
        const { data: res } = await api.get(`/disputes?${params}`);
        setData(res.data);
      } catch {} finally { setLoading(false); }
    }
    load();
  }, [page, statusFilter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Disputes</h1>
        <select className="input w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {['opened','under_review','evidence_requested','mediation','resolved_buyer','resolved_seller','resolved_split','escalated','closed'].map(s => (
            <option key={s} value={s}>{s.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden p-0">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Dispute</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Transaction</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Category</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data?.data.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">No disputes found</td></tr>
              ) : data?.data.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <Link to={`/disputes/${d.id}`} className="font-medium text-primary-600 hover:text-primary-700">{d.dispute_number}</Link>
                  </td>
                  <td className="px-6 py-4 text-sm">{d.transaction_title}</td>
                  <td className="px-6 py-4 text-sm capitalize">{d.category.replace(/_/g,' ')}</td>
                  <td className="px-6 py-4"><StatusBadge status={d.status} /></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(d.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && <div className="px-6 py-4 border-t"><Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} /></div>}
        </div>
      )}
    </div>
  );
}
