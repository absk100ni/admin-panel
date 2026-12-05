import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, Package, RefreshCw, Search } from 'lucide-react';
import { getInventory } from '../services/api';

const PAGE_SIZE = 25;

const emptySummary = { active_products: 0, total_units: 0, low_stock: 0, out_of_stock: 0 };

export default function InventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [summary, setSummary] = useState(emptySummary);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const requestSeq = useRef(0);
  const searchReady = useRef(false);

  const load = () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError('');
    getInventory({ page, limit: PAGE_SIZE, search: search.trim() || undefined })
      .then((response) => {
        if (seq !== requestSeq.current) return;
        setProducts(response.data.products || []);
        setSummary({ ...emptySummary, ...(response.data.summary || {}) });
        setLowStockProducts(response.data.low_stock_products || []);
        setTotalProducts(response.data.total || 0);
        setTotalPages(Math.max(1, response.data.total_pages || 1));
      })
      .catch((requestError: any) => {
        if (seq !== requestSeq.current) return;
        setProducts([]);
        setSummary(emptySummary);
        setLowStockProducts([]);
        setTotalProducts(0);
        setTotalPages(1);
        setError(requestError.response?.data?.error || 'Inventory could not be loaded. Please try again.');
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
  };

  useEffect(() => { load(); }, [page]);
  useEffect(() => {
    if (!searchReady.current) {
      searchReady.current = true;
      return;
    }
    setPage(1);
    const timer = window.setTimeout(load, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="mt-1 text-sm text-gray-500">Catalog-wide stock totals and products that need replenishment.</p>
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-3 py-2 bg-white border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="stat-card">
          <p className="text-3xl font-bold text-gray-900">{summary.active_products.toLocaleString('en-IN')}</p>
          <p className="text-sm text-gray-500 mt-1">Active Products</p>
        </div>
        <div className="stat-card">
          <p className="text-3xl font-bold text-gray-900">{summary.total_units.toLocaleString('en-IN')}</p>
          <p className="text-sm text-gray-500 mt-1">Active Units in Stock</p>
        </div>
        <div className="stat-card">
          <p className="text-3xl font-bold text-amber-600">{summary.low_stock.toLocaleString('en-IN')}</p>
          <p className="text-sm text-gray-500 mt-1">Low Stock (1–20)</p>
        </div>
        <div className="stat-card">
          <p className="text-3xl font-bold text-red-600">{summary.out_of_stock.toLocaleString('en-IN')}</p>
          <p className="text-sm text-gray-500 mt-1">Out of Stock</p>
        </div>
      </div>

      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <h2 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Products to replenish first
          </h2>
          <div className="space-y-1">
            {lowStockProducts.map((product) => (
              <div key={product.id} className="flex items-center justify-between gap-4 text-sm">
                <span className="text-amber-700">{product.name}</span>
                <span className="font-medium text-amber-800 whitespace-nowrap">{product.stock} units left</span>
              </div>
            ))}
          </div>
          {summary.low_stock > lowStockProducts.length && <p className="mt-2 text-xs text-amber-700">Showing the {lowStockProducts.length} lowest-stock products.</p>}
        </div>
      )}

      <div className="relative max-w-sm mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          aria-label="Search inventory"
          className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
          placeholder="Search by product name or SKU..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="table-header">Product</th>
              <th className="table-header">Category</th>
              <th className="table-header">SKU</th>
              <th className="table-header">Price</th>
              <th className="table-header">Stock</th>
              <th className="table-header">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="table-cell text-center py-8">
                <span className="inline-flex items-center gap-2 text-gray-400"><Loader2 className="w-4 h-4 animate-spin" /> Loading inventory...</span>
              </td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={6} className="table-cell text-center text-gray-400 py-8">{search.trim() ? 'No inventory matches this search' : 'No products found'}</td></tr>
            ) : products.map((product) => (
              <tr key={product.id} className="hover:bg-gray-50">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    {product.thumbnail ? (
                      <img src={product.thumbnail} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                        <Package className="w-5 h-5 text-gray-300" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-gray-400">{product.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="table-cell text-sm">{product.category || '—'}</td>
                <td className="table-cell text-xs font-mono">{product.sku || '—'}</td>
                <td className="table-cell font-medium">₹{((product.price || 0) / 100).toLocaleString('en-IN')}</td>
                <td className="table-cell">
                  <span className={`badge ${product.stock > 20 ? 'badge-green' : product.stock > 0 ? 'badge-yellow' : 'badge-red'}`}>
                    {product.stock ?? 0}
                  </span>
                </td>
                <td className="table-cell">
                  <span className={`badge ${product.is_active ? 'badge-green' : 'badge-gray'}`}>
                    {product.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalProducts > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalProducts)} of {totalProducts} products</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-40">Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages} className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
