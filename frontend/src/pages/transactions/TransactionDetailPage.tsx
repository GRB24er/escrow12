import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Package, CheckCircle, XCircle, AlertTriangle, DollarSign, Clock, Truck } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Transaction, Message } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_STEPS = ['draft', 'awaiting_funding', 'funded', 'goods_shipped', 'goods_received', 'inspection_period', 'approved', 'completed'];

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [txn, setTxn] = useState<Transaction | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const [txnRes, msgRes] = await Promise.all([
        api.get(`/transactions/${id}`),
        api.get(`/transactions/${id}/messages`),
      ]);
      setTxn(txnRes.data.data);
      setMessages(msgRes.data.data);
    } catch {} finally { setLoading(false); }
  }

  async function handleAction(action: string, data?: Record<string, unknown>) {
    setActionLoading(action);
    try {
      if (action === 'approve') await api.post(`/transactions/${id}/approve`);
      else if (action === 'cancel') await api.post(`/transactions/${id}/cancel`, { reason: 'Cancelled by user' });
      else if (action === 'fund') {
        const { data: res } = await api.post('/payments/create-intent', { transactionId: id });
        toast.success(`Payment intent created. Client secret available for Stripe.`);
      } else if (action === 'ship') await api.put(`/transactions/${id}/status`, { status: 'goods_shipped', ...data });
      else if (action === 'receive') await api.put(`/transactions/${id}/status`, { status: 'goods_received' });
      else if (action === 'dispute') navigate(`/disputes?transactionId=${id}&action=create`);
      toast.success(`Action completed`);
      await loadData();
    } catch {} finally { setActionLoading(''); }
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    if (!newMsg.trim()) return;
    try {
      await api.post(`/transactions/${id}/messages`, { content: newMsg, transactionId: id });
      setNewMsg('');
      const { data } = await api.get(`/transactions/${id}/messages`);
      setMessages(data.data);
    } catch {}
  }

  if (loading || !txn) return <LoadingSpinner size="lg" />;

  const isBuyer = user?.id === txn.buyer_id;
  const isSeller = user?.id === txn.seller_id;
  const currentStepIdx = STATUS_STEPS.indexOf(txn.status);

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{txn.title}</h1>
          <p className="text-gray-500">{txn.transaction_number}</p>
        </div>
        <StatusBadge status={txn.status} />
      </div>

      {/* Progress timeline */}
      {!['cancelled', 'refunded', 'disputed'].includes(txn.status) && (
        <div className="card mb-6">
          <h3 className="font-semibold mb-4">Progress</h3>
          <div className="flex items-center gap-1">
            {STATUS_STEPS.map((s, i) => (
              <div key={s} className="flex items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs shrink-0 ${
                  i <= currentStepIdx ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>{i < currentStepIdx ? <CheckCircle size={16} /> : i + 1}</div>
                {i < STATUS_STEPS.length - 1 && <div className={`flex-1 h-1 mx-1 ${i < currentStepIdx ? 'bg-primary-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            {STATUS_STEPS.map(s => <span key={s} className="text-center">{s.replace(/_/g, ' ')}</span>)}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Transaction details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="font-semibold mb-4">Details</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500">Amount:</span> <strong className="ml-2">${parseFloat(txn.amount).toLocaleString()} {txn.currency}</strong></div>
              <div><span className="text-gray-500">Escrow Fee:</span> <strong className="ml-2">${parseFloat(txn.escrow_fee).toLocaleString()}</strong></div>
              <div><span className="text-gray-500">Type:</span> <span className="ml-2 capitalize">{txn.type.replace(/_/g, ' ')}</span></div>
              <div><span className="text-gray-500">Inspection:</span> <span className="ml-2">{txn.inspection_period_days} days</span></div>
              <div><span className="text-gray-500">Buyer:</span> <span className="ml-2">{txn.buyer_email || 'Not assigned'}</span></div>
              <div><span className="text-gray-500">Seller:</span> <span className="ml-2">{txn.seller_email || 'Not assigned'}</span></div>
              {txn.tracking_number && <div><span className="text-gray-500">Tracking:</span> <span className="ml-2">{txn.tracking_number}</span></div>}
              <div><span className="text-gray-500">Created:</span> <span className="ml-2">{new Date(txn.created_at).toLocaleDateString()}</span></div>
            </div>
            {txn.description && <div className="mt-4 pt-4 border-t"><p className="text-sm text-gray-600">{txn.description}</p></div>}
            {txn.terms && <div className="mt-4 pt-4 border-t"><h4 className="font-medium text-sm mb-1">Terms</h4><p className="text-sm text-gray-600">{txn.terms}</p></div>}
          </div>

          {/* Milestones */}
          {txn.milestones && txn.milestones.length > 0 && (
            <div className="card">
              <h3 className="font-semibold mb-4">Milestones</h3>
              <div className="space-y-3">
                {txn.milestones.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">{m.title}</p>
                      {m.description && <p className="text-sm text-gray-500">{m.description}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${parseFloat(m.amount).toLocaleString()}</p>
                      <StatusBadge status={m.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="card">
            <h3 className="font-semibold mb-4">Messages</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto mb-4">
              {messages.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No messages yet</p>
              ) : messages.map((msg) => (
                <div key={msg.id} className={`p-3 rounded-lg ${msg.is_system ? 'bg-blue-50 text-blue-800' : msg.user_id === user?.id ? 'bg-primary-50 ml-8' : 'bg-gray-50 mr-8'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">{msg.is_system ? 'System' : `${msg.first_name} ${msg.last_name}`}</span>
                    <span className="text-xs text-gray-400">{new Date(msg.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm">{msg.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <input className="input flex-1" placeholder="Type a message..." value={newMsg} onChange={(e) => setNewMsg(e.target.value)} />
              <button type="submit" className="btn-primary"><Send size={18} /></button>
            </form>
          </div>
        </div>

        {/* Actions sidebar */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold mb-4">Actions</h3>
            <div className="space-y-2">
              {txn.status === 'draft' && (
                <button onClick={() => handleAction('fund')} disabled={!!actionLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  <DollarSign size={16} /> Fund Escrow
                </button>
              )}
              {txn.status === 'awaiting_funding' && isBuyer && (
                <button onClick={() => handleAction('fund')} disabled={!!actionLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  <DollarSign size={16} /> Complete Payment
                </button>
              )}
              {txn.status === 'funded' && isSeller && (
                <button onClick={() => handleAction('ship')} disabled={!!actionLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  <Truck size={16} /> Mark as Shipped
                </button>
              )}
              {txn.status === 'goods_shipped' && isBuyer && (
                <button onClick={() => handleAction('receive')} disabled={!!actionLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  <Package size={16} /> Confirm Receipt
                </button>
              )}
              {(txn.status === 'inspection_period' || txn.status === 'goods_received') && isBuyer && (
                <button onClick={() => handleAction('approve')} disabled={!!actionLoading}
                  className="btn-success w-full flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> Approve & Release Funds
                </button>
              )}
              {!['completed', 'cancelled', 'refunded'].includes(txn.status) && (
                <>
                  <button onClick={() => handleAction('dispute')}
                    className="btn-danger w-full flex items-center justify-center gap-2">
                    <AlertTriangle size={16} /> Open Dispute
                  </button>
                  {['draft', 'awaiting_funding'].includes(txn.status) && (
                    <button onClick={() => handleAction('cancel')} disabled={!!actionLoading}
                      className="btn-secondary w-full flex items-center justify-center gap-2">
                      <XCircle size={16} /> Cancel Transaction
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold mb-4">Timeline</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2"><Clock size={14} className="text-gray-400" /><span>Created: {new Date(txn.created_at).toLocaleDateString()}</span></div>
              {txn.funded_at && <div className="flex items-center gap-2"><DollarSign size={14} className="text-green-500" /><span>Funded: {new Date(txn.funded_at).toLocaleDateString()}</span></div>}
              {txn.shipped_at && <div className="flex items-center gap-2"><Truck size={14} className="text-blue-500" /><span>Shipped: {new Date(txn.shipped_at).toLocaleDateString()}</span></div>}
              {txn.completed_at && <div className="flex items-center gap-2"><CheckCircle size={14} className="text-green-500" /><span>Completed: {new Date(txn.completed_at).toLocaleDateString()}</span></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
