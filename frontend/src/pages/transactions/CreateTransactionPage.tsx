import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const txnTypes = [
  { value: 'general', label: 'General Commerce', desc: 'Buy/sell goods and services' },
  { value: 'real_estate', label: 'Real Estate', desc: 'Property transactions' },
  { value: 'vehicle', label: 'Vehicle', desc: 'Car, boat, or vehicle sales' },
  { value: 'domain_name', label: 'Domain Name', desc: 'Website domain transfers' },
  { value: 'freelance', label: 'Freelance', desc: 'Freelance project payments' },
  { value: 'merchandise', label: 'Merchandise', desc: 'Physical goods' },
  { value: 'services', label: 'Services', desc: 'Professional services' },
  { value: 'milestone', label: 'Milestone', desc: 'Multi-phase projects' },
];

export default function CreateTransactionPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    type: '', title: '', description: '', amount: '', currency: 'USD',
    buyerEmail: '', sellerEmail: '', inspectionPeriodDays: '3',
    shippingRequired: false, terms: '',
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        amount: parseFloat(form.amount),
        inspectionPeriodDays: parseInt(form.inspectionPeriodDays),
      };
      const { data } = await api.post('/transactions', payload);
      toast.success('Transaction created!');
      navigate(`/transactions/${data.data.id}`);
    } catch {} finally { setLoading(false); }
  };

  const steps = ['Type', 'Details', 'Counterparty', 'Terms', 'Review'];
  const fee = form.amount ? (parseFloat(form.amount) * 0.035).toFixed(2) : '0.00';

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft size={18} /> Back
      </button>
      <h1 className="text-2xl font-bold mb-6">Create New Transaction</h1>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              i + 1 < step ? 'bg-primary-600 text-white' : i + 1 === step ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-600' : 'bg-gray-100 text-gray-500'
            }`}>{i + 1 < step ? <Check size={16} /> : i + 1}</div>
            <span className={`text-sm hidden sm:block ${i + 1 === step ? 'text-primary-700 font-medium' : 'text-gray-500'}`}>{s}</span>
            {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${i + 1 < step ? 'bg-primary-600' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          {/* Step 1: Type */}
          {step === 1 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Select Transaction Type</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {txnTypes.map((t) => (
                  <button key={t.value} type="button"
                    onClick={() => setForm({ ...form, type: t.value })}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      form.type === t.value ? 'border-primary-600 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <p className="font-medium">{t.label}</p>
                    <p className="text-sm text-gray-500">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Details */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Transaction Details</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input className="input" value={form.title} onChange={set('title')} placeholder="e.g., Website Development Project" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea className="input h-32" value={form.description} onChange={set('description')} placeholder="Detailed description of the transaction..." required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                  <input type="number" step="0.01" min="1" className="input" value={form.amount} onChange={set('amount')} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                  <select className="input" value={form.currency} onChange={set('currency')}>
                    {['USD','EUR','GBP','CAD','AUD'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              {form.amount && (
                <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm">
                  Escrow fee (3.5%): <strong>${fee}</strong> | Total: <strong>${(parseFloat(form.amount) + parseFloat(fee)).toFixed(2)}</strong>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Counterparty */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Counterparty Details</h2>
              <p className="text-sm text-gray-500 mb-4">Enter the email of the other party. Leave blank if you'll invite them later.</p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Buyer Email</label>
                <input type="email" className="input" value={form.buyerEmail} onChange={set('buyerEmail')} placeholder="buyer@example.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seller Email</label>
                <input type="email" className="input" value={form.sellerEmail} onChange={set('sellerEmail')} placeholder="seller@example.com" />
              </div>
            </div>
          )}

          {/* Step 4: Terms */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Terms & Conditions</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Period (days)</label>
                <input type="number" min="1" max="30" className="input" value={form.inspectionPeriodDays} onChange={set('inspectionPeriodDays')} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.shippingRequired} onChange={set('shippingRequired') as any} className="w-4 h-4 text-primary-600 rounded" />
                <span className="text-sm">Shipping required</span>
              </label>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Terms</label>
                <textarea className="input h-32" value={form.terms} onChange={set('terms')} placeholder="Any additional terms or conditions..." />
              </div>
            </div>
          )}

          {/* Step 5: Review */}
          {step === 5 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Review Transaction</h2>
              <div className="space-y-3 divide-y">
                <div className="flex justify-between py-2"><span className="text-gray-500">Type</span><span className="font-medium capitalize">{form.type.replace(/_/g, ' ')}</span></div>
                <div className="flex justify-between py-2"><span className="text-gray-500">Title</span><span className="font-medium">{form.title}</span></div>
                <div className="flex justify-between py-2"><span className="text-gray-500">Amount</span><span className="font-medium">${parseFloat(form.amount || '0').toLocaleString()} {form.currency}</span></div>
                <div className="flex justify-between py-2"><span className="text-gray-500">Escrow Fee</span><span className="font-medium">${fee}</span></div>
                <div className="flex justify-between py-2"><span className="text-gray-500">Inspection Period</span><span className="font-medium">{form.inspectionPeriodDays} days</span></div>
                <div className="flex justify-between py-2"><span className="text-gray-500">Shipping</span><span className="font-medium">{form.shippingRequired ? 'Required' : 'Not required'}</span></div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-4 border-t">
            <button type="button" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}
              className="btn-secondary flex items-center gap-1 disabled:opacity-40">
              <ArrowLeft size={16} /> Previous
            </button>
            {step < 5 ? (
              <button type="button" onClick={() => setStep(step + 1)}
                disabled={(step === 1 && !form.type) || (step === 2 && (!form.title || !form.amount))}
                className="btn-primary flex items-center gap-1 disabled:opacity-40">
                Next <ArrowRight size={16} />
              </button>
            ) : (
              <button type="submit" disabled={loading} className="btn-primary flex items-center gap-1">
                {loading ? 'Creating...' : 'Create Transaction'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
