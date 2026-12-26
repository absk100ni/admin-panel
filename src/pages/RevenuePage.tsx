import { useEffect, useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CreditCard, DollarSign, Loader2, Package, ShoppingBag } from 'lucide-react';
import { getRevenueData } from '../services/api';

const periodLabels: Record<string, string> = { '7d': '7 days', '30d': '30 days', '90d': '90 days' };

function humanize(value: string) {
  if (!value) return 'Unknown';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase());
}

export default function RevenuePage() {
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('30d');
  const requestSeq = useRef(0);

  useEffect(() => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError('');
    getRevenueData(period)
      .then((response) => {
        if (seq !== requestSeq.current) return;
        const revenue = response.data || {};
        setRevenueData(Array.isArray(revenue.daily_revenue) ? revenue.daily_revenue : []);
        setSummary(revenue);
      })
      .catch((requestError: any) => {
        if (seq !== requestSeq.current) return;
        setError(requestError.response?.data?.error || 'Revenue data could not be loaded. No financial totals are shown.');
        setRevenueData([]);
        setSummary(null);
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
  }, [period]);

  const totalRevenue = summary?.total_revenue || 0;
  const totalOrders = summary?.total_paid_orders || 0;
  const avgOrderValue = summary?.avg_order_value || 0;
  const totalItems = summary?.total_items_sold || 0;
  const statusBreakdown = Object.entries(summary?.status_breakdown || {}).sort((a: any, b: any) => b[1] - a[1]);
  const paymentBreakdown = Object.entries(summary?.payment_breakdown || {}).sort((a: any, b: any) => b[1] - a[1]);
  const topProducts = summary?.top_products || [];
  const formatMoney = (value: number) => `₹${(value / 100).toLocaleString('en-IN')}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Revenue & Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Collected revenue after recorded refunds, grouped by IST business day.</p>
        </div>
        <div className="flex gap-1">
          {['7d', '30d', '90d'].map((value) => (
            <button key={value} onClick={() => setPeriod(value)} aria-pressed={period === value}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${period === value ? 'bg-primary-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}>
              {value === '7d' ? '7 Days' : value === '30d' ? '30 Days' : '90 Days'}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary-500" /></div>
      ) : !error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <MetricCard icon={<DollarSign className="w-5 h-5 text-green-600" />} iconClass="bg-green-50" label={`Revenue · ${periodLabels[period]}`} value={formatMoney(totalRevenue)} />
            <MetricCard icon={<ShoppingBag className="w-5 h-5 text-blue-600" />} iconClass="bg-blue-50" label="Paid Orders" value={totalOrders.toLocaleString('en-IN')} />
            <MetricCard icon={<CreditCard className="w-5 h-5 text-purple-600" />} iconClass="bg-purple-50" label="Average Order Value" value={formatMoney(avgOrderValue)} />
            <MetricCard icon={<Package className="w-5 h-5 text-amber-600" />} iconClass="bg-amber-50" label="Items Sold" value={totalItems.toLocaleString('en-IN')} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-xl border p-6 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Daily Revenue</h2>
              {revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(value) => value?.slice(5) || value} />
                    <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(value) => `₹${(value / 100).toLocaleString('en-IN')}`} />
                    <Tooltip formatter={(value: number) => [formatMoney(value), 'Revenue']} labelFormatter={(label) => `Date: ${label}`} />
                    <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ r: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <EmptyChart text="No paid-order revenue in this period" />}
            </div>

            <div className="bg-white rounded-xl border p-6 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Daily Paid Orders</h2>
              {revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" tickFormatter={(value) => value?.slice(5) || value} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <Tooltip formatter={(value: number) => [value, 'Paid orders']} labelFormatter={(label) => `Date: ${label}`} />
                    <Bar dataKey="orders" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <EmptyChart text="No paid orders in this period" />}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Breakdown title="Order Status" rows={statusBreakdown} />
            <Breakdown title="Payment Status" rows={paymentBreakdown} />
            <div className="bg-white rounded-xl border p-6 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-4">Top Products</h2>
              {topProducts.length === 0 ? <p className="text-sm text-gray-400">No paid product sales in this period.</p> : (
                <div className="space-y-3">
                  {topProducts.map((product: any) => (
                    <div key={product.name} className="flex items-start justify-between gap-4 text-sm">
                      <span className="text-gray-700">{product.name}</span>
                      <span className="font-semibold text-gray-900 whitespace-nowrap">{product.quantity} sold</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({ icon, iconClass, label, value }: { icon: React.ReactNode; iconClass: string; label: string; value: string }) {
  return <div className="stat-card"><div className="flex items-center gap-3 mb-2"><div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconClass}`}>{icon}</div><span className="text-sm text-gray-500">{label}</span></div><p className="text-2xl font-bold">{value}</p></div>;
}

function EmptyChart({ text }: { text: string }) {
  return <div className="h-[300px] flex items-center justify-center text-gray-400 text-sm">{text}</div>;
}

function Breakdown({ title, rows }: { title: string; rows: [string, unknown][] }) {
  return <div className="bg-white rounded-xl border p-6 shadow-sm"><h2 className="font-semibold text-gray-900 mb-4">{title}</h2>{rows.length === 0 ? <p className="text-sm text-gray-400">No orders in this period.</p> : <div className="space-y-3">{rows.map(([key, count]) => <div key={key || 'unknown'} className="flex items-center justify-between text-sm"><span className="text-gray-600">{humanize(key)}</span><span className="font-semibold text-gray-900">{Number(count).toLocaleString('en-IN')}</span></div>)}</div>}</div>;
}
