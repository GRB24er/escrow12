import { useState, useEffect } from 'react';
import { Search, Lock, Unlock } from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

export default function AdminUsersPage() {
  const [data, setData] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadUsers(); }, [page, search]);

  async function loadUsers() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search) params.set('search', search);
      const { data: res } = await api.get(`/admin/users?${params}`);
      setData(res.data);
    } catch {} finally { setLoading(false); }
  }

  async function toggleLock(userId: string, isLocked: boolean) {
    try {
      await api.put(`/admin/users/${userId}/${isLocked ? 'unlock' : 'lock'}`);
      toast.success(`User ${isLocked ? 'unlocked' : 'locked'}`);
      loadUsers();
    } catch {}
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">User Management</h1>
      <div className="card mb-6">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-10" placeholder="Search users by name or email..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card overflow-hidden p-0">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">User</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Role</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Joined</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data?.data.map((u: any) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium">{u.first_name} {u.last_name}</p>
                    <p className="text-sm text-gray-500">{u.email}</p>
                  </td>
                  <td className="px-6 py-4 capitalize text-sm">{u.role}</td>
                  <td className="px-6 py-4">
                    {u.is_locked ? <StatusBadge status="rejected" /> : u.is_verified ? <StatusBadge status="verified" /> : <StatusBadge status="pending" />}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <button onClick={() => toggleLock(u.id, u.is_locked)}
                      className={`flex items-center gap-1 text-sm ${u.is_locked ? 'text-green-600 hover:text-green-700' : 'text-red-600 hover:text-red-700'}`}>
                      {u.is_locked ? <><Unlock size={14} /> Unlock</> : <><Lock size={14} /> Lock</>}
                    </button>
                  </td>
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
