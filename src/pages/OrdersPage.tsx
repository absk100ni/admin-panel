import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RefreshCw, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import toast from '../utils/toast';
import { getOrders, updateOrderStatus } from '../services/api';

// Admin can only cancel pre-dispatch orders. Payment and Shipmozo own every
// forward transition; returns/refunds have their own explicit workflows.
const ADMIN_CANCELLABLE = new Set(['pending_payment', 'placed', 'confirmed', 'processing']);
const SHIPMOZO_MANAGED = new Set(['shipped', 'out_for_delivery', 'delivery_failed', 'rto_in_transit']);
const CLOSED_STATUSES = new Set(['delivered', 'cancelled', 'expired', 'abandoned', 'returned', 'rto_delivered']);

const shipmozoCancellationResolved = (order: any) => {
  if (!order.shipmozo_order_id) return true;
  const status = String(order.shipmozo_push_status || '').toLowerCase();
  return status.includes('cancel');
};

// Must mirror backend order state machine (internal/order/state_machine.go)
const allStatuses = [
  'all', 'pending_payment', 'confirmed', 'processing', 'shipped',
  'out_for_delivery', 'delivered', 'delivery_failed', 'rto_in_transit', 'rto_delivered',
  'cancelled', 'expired', 'abandoned',
];

const statusLabels: Record<string, string> = {
  pending_payment: 'Pending Payment', out_for_delivery: 'Out for Delivery',
  delivery_failed: 'Delivery Failed (NDR)', rto_in_transit: 'Returning to Origin', rto_delivered: 'Returned to Origin',
};

const badgeMap: Record<string, string> = {
  pending_payment: 'badge-yellow', placed: 'badge-yellow', confirmed: 'badge-blue',
  processing: 'badge-purple', shipped: 'badge-blue', out_for_delivery: 'badge-blue',
  delivered: 'badge-green', cancelled: 'badge-red', expired: 'badge-red', abandoned: 'badge-gray',
  delivery_failed: 'badge-red', rto_in_transit: 'badge-yellow', rto_delivered: 'badge-red', returned: 'badge-gray',
};

// P0-4: Payment status filter options
// Real backend payment_status values ('failed' is never set on orders)
const paymentStatuses = ['all', 'pending', 'paid', 'refund_pending', 'refunded'];
const paymentStatusLabels: Record<string, string> = {
  all: 'All Payments', pending: 'Pending', paid: 'Paid', refund_pending: 'Refund Pending', refunded: 'Refunded',
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const requestSeq = useRef(0);

  const load = () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    getOrders({
      q: search.trim() || undefined,
      status: filter === 'all' ? undefined : filter,
      payment_status: paymentFilter === 'all' ? undefined : paymentFilter,
      from: dateFrom || undefined,
      to: dateTo || undefined,
      page,
      limit: 25,
    })
      .then(r => {
        if (seq !== requestSeq.current) return;
        setOrders(r.data.orders || []);
        setTotalPages(Math.max(1, r.data.total_pages || 1));
        setTotalOrders(r.data.total || 0);
      })
      .catch(() => {
        if (seq === requestSeq.current) toast.error('Orders could not be loaded. Please try again.');
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
  };

  useEffect(() => { load(); }, [filter, paymentFilter, dateFrom, dateTo, page]);
  // Debounced server-side search — matches order number, id, customer name/phone across ALL orders
  useEffect(() => { const t = setTimeout(load, 350); return () => clearTimeout(t); }, [search]);

  const handleCancelOrder = async (order: any) => {
    const providerOrder = Boolean(order.shipmozo_order_id && !shipmozoCancellationResolved(order));
    const prompt = providerOrder
      ? 'First cancel this order in Shipmozo. Continue only if Shipmozo now shows it as cancelled. Verify and cancel locally?'
      : `Cancel order ${order.order_number || order.id}? Reserved stock and coupon usage will be released${order.payment_status === 'paid' ? ' and the captured online payment will be sent for refund' : ''}.`;
    if (!window.confirm(prompt)) return;
    try {
      await updateOrderStatus(order.id, 'cancelled');
      toast.success('Order cancelled');
      load();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Order could not be cancelled';
      toast.error(msg);
      load();
    }
  };

  const filtered = orders; // search is server-side now (order number / id / name / phone)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <button onClick={load} aria-label="Refresh orders" className="flex items-center gap-2 px-3 py-2 bg-white border rounded-lg text-sm hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap items-end">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input aria-label="Search orders" className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm" placeholder="Search orders..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {/* P0-4: Payment status filter */}
        <div>
          <label htmlFor="order-payment-filter" className="block text-xs font-medium text-gray-500 mb-1">Payment Status</label>
          <select id="order-payment-filter" className="border rounded-lg px-3 py-2 text-sm" value={paymentFilter}
            onChange={e => { setPaymentFilter(e.target.value); setPage(1); }}>
            {paymentStatuses.map(s => (
              <option key={s} value={s}>{paymentStatusLabels[s]}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <input type="date" aria-label="Orders from date" className="border rounded-lg px-3 py-2 text-sm" value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1); }} />
          <span className="text-gray-400 text-sm">to</span>
          <input type="date" aria-label="Orders to date" className="border rounded-lg px-3 py-2 text-sm" value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1); }} />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo(''); setPage(1); }}
              className="text-xs text-red-500 hover:underline">Clear</button>
          )}
        </div>
      </div>

      {/* P0-4: Order status filter tabs including pending_payment and expired */}
      <div className="flex gap-1 mb-6 flex-wrap">
        {allStatuses.map(s => (
          <button key={s} onClick={() => { setFilter(s); setPage(1); }} aria-pressed={filter === s}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${filter === s ? 'bg-primary-600 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}>
            {statusLabels[s] || s}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="table-header">Order ID</th>
              <th className="table-header">Customer</th>
              <th className="table-header">Product</th>
              <th className="table-header">Amount</th>
              <th className="table-header">Status</th>
              <th className="table-header">Payment</th>
              <th className="table-header">Date</th>
              <th className="table-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="table-cell text-center py-8">
                <div className="flex items-center justify-center gap-2 text-gray-400">
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
                  Loading...
                </div>
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="table-cell text-center text-gray-400 py-8">No orders found</td></tr>
            ) : filtered.map(o => {
              const cancellable = ADMIN_CANCELLABLE.has(o.status);
              const needsShipmozoVerification = cancellable && Boolean(o.shipmozo_order_id) && !shipmozoCancellationResolved(o);
              return (
                <tr key={o.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/orders/${o.id}`)}>
                  <td className="table-cell font-mono text-xs">
                    <div className="font-semibold">{o.order_number || `#${o.id?.slice(0, 8)}`}</div>
                    <div className="text-[10px] text-gray-400">#{o.id?.slice(0, 8)}</div>
                  </td>
                  <td className="table-cell">{o.shipping_address?.name || 'N/A'}{o.is_guest && <span className="ml-1.5 px-1.5 py-0.5 bg-violet-100 text-violet-700 rounded text-[10px] font-semibold align-middle">GUEST</span>}<br/><span className="text-xs text-gray-400">{o.shipping_address?.city}</span></td>
                  <td className="table-cell">{o.items?.[0]?.name || 'N/A'}{(o.items?.length || 0) > 1 && <span className="text-xs text-gray-400"> +{o.items.length - 1} more</span>}</td>
                  <td className="table-cell font-medium">₹{((o.total || o.price || 0) / 100).toLocaleString('en-IN')}</td>
                  <td className="table-cell"><span className={`badge ${badgeMap[o.status] || 'badge-gray'}`}>{o.status}</span></td>
                  <td className="table-cell">
                    <span className={`badge ${o.payment_status === 'paid' ? 'badge-green' : 'badge-yellow'}`}>{o.payment_status === 'paid' && (o.cod_amount || 0) > 0 && !o.cod_collected ? 'paid · COD due' : (o.payment_status || 'pending')}</span>
                    {o.payment_plan === 'partial' && <span className="text-[10px] text-gray-400 block">Partial</span>}
                  </td>
                  <td className="table-cell text-xs">{o.created_at ? format(new Date(o.created_at), 'dd MMM yyyy') : ''}</td>
                  <td className="table-cell" onClick={e => e.stopPropagation()}>
                    {cancellable ? (
                      <div className="flex flex-col items-start gap-1">
                        <button
                          onClick={() => handleCancelOrder(o)}
                          className={`rounded px-2.5 py-1.5 text-xs font-medium ${needsShipmozoVerification ? 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100' : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'}`}
                        >
                          {needsShipmozoVerification ? 'Verify Shipmozo cancellation' : 'Cancel order'}
                        </button>
                        {needsShipmozoVerification && <span className="max-w-40 text-[10px] leading-tight text-gray-500">Cancel in Shipmozo first</span>}
                      </div>
                    ) : SHIPMOZO_MANAGED.has(o.status) ? (
                      <span className="text-xs font-medium text-blue-600">Managed by Shipmozo</span>
                    ) : CLOSED_STATUSES.has(o.status) ? (
                      <span className="text-xs text-gray-400 italic">Closed</span>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No action</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalOrders > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
          <span>Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, totalOrders)} of {totalOrders} orders</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page <= 1}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button onClick={() => setPage(current => Math.min(totalPages, current + 1))} disabled={page >= totalPages}
              className="rounded-lg border bg-white px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
