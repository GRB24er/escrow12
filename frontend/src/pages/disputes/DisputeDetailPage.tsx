import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Dispute, Message } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

export default function DisputeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, [id]);

  async function loadData() {
    try {
      const [dRes, mRes] = await Promise.all([
        api.get(`/disputes/${id}`),
        api.get(`/disputes/${id}/messages`),
      ]);
      setDispute(dRes.data.data);
      setMessages(mRes.data.data);
    } catch {} finally { setLoading(false); }
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    if (!newMsg.trim()) return;
    try {
      await api.post(`/disputes/${id}/messages`, { message: newMsg });
      setNewMsg('');
      const { data } = await api.get(`/disputes/${id}/messages`);
      setMessages(data.data);
    } catch {}
  }

  async function handleEscalate() {
    try {
      await api.put(`/disputes/${id}/escalate`);
      toast.success('Dispute escalated');
      loadData();
    } catch {}
  }

  if (loading || !dispute) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{dispute.dispute_number}</h1>
          <p className="text-gray-500">Transaction: {dispute.transaction_title}</p>
        </div>
        <StatusBadge status={dispute.status} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="font-semibold mb-4">Dispute Details</h3>
            <div className="space-y-3 text-sm">
              <div><span className="text-gray-500">Category:</span> <span className="ml-2 capitalize">{dispute.category.replace(/_/g, ' ')}</span></div>
              <div><span className="text-gray-500">Desired Resolution:</span> <span className="ml-2 capitalize">{dispute.desired_resolution.replace(/_/g, ' ')}</span></div>
              <div><span className="text-gray-500">Transaction Amount:</span> <span className="ml-2 font-semibold">${parseFloat(dispute.transaction_amount || '0').toLocaleString()}</span></div>
              <div className="pt-3 border-t"><h4 className="font-medium mb-1">Reason</h4><p className="text-gray-600">{dispute.reason}</p></div>
              {dispute.resolution_notes && (
                <div className="pt-3 border-t bg-green-50 p-3 rounded-lg"><h4 className="font-medium mb-1">Resolution</h4><p className="text-gray-600">{dispute.resolution_notes}</p></div>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="card">
            <h3 className="font-semibold mb-4">Evidence & Messages</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto mb-4">
              {messages.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No messages yet</p>
              ) : messages.map((msg) => (
                <div key={msg.id} className={`p-3 rounded-lg ${msg.is_internal ? 'bg-yellow-50 border border-yellow-200' : msg.user_id === user?.id ? 'bg-primary-50 ml-8' : 'bg-gray-50 mr-8'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">{msg.first_name} {msg.last_name}</span>
                    {msg.is_internal && <span className="badge bg-yellow-100 text-yellow-700">Internal</span>}
                    <span className="text-xs text-gray-400">{new Date(msg.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm">{msg.message}</p>
                </div>
              ))}
            </div>
            {!['closed','resolved_buyer','resolved_seller','resolved_split'].includes(dispute.status) && (
              <form onSubmit={sendMessage} className="flex gap-2">
                <input className="input flex-1" placeholder="Add evidence or message..." value={newMsg} onChange={(e) => setNewMsg(e.target.value)} />
                <button type="submit" className="btn-primary"><Send size={18} /></button>
              </form>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold mb-4">Actions</h3>
            {!['closed','resolved_buyer','resolved_seller','resolved_split','escalated'].includes(dispute.status) && (
              <button onClick={handleEscalate} className="btn-danger w-full">Escalate Dispute</button>
            )}
            {['resolved_buyer','resolved_seller','resolved_split'].includes(dispute.status) && (
              <div className="bg-green-50 text-green-800 p-3 rounded-lg text-sm">
                This dispute has been resolved.
                {dispute.buyer_refund_amount && <p className="mt-1">Buyer refund: ${dispute.buyer_refund_amount}</p>}
                {dispute.seller_amount && <p>Seller amount: ${dispute.seller_amount}</p>}
              </div>
            )}
          </div>
          <div className="card">
            <h3 className="font-semibold mb-2">Info</h3>
            <div className="text-sm space-y-2">
              <p><span className="text-gray-500">Opened by:</span> {dispute.opened_by_name}</p>
              <p><span className="text-gray-500">Opened:</span> {new Date(dispute.created_at).toLocaleDateString()}</p>
              {dispute.resolved_at && <p><span className="text-gray-500">Resolved:</span> {new Date(dispute.resolved_at).toLocaleDateString()}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
