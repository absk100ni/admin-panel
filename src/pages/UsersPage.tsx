import { useEffect, useRef, useState } from 'react';
import { Calendar, Loader2, Search } from 'lucide-react';
import { getUsers } from '../services/api';

const PAGE_SIZE = 25;

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const requestSeq = useRef(0);
  const searchReady = useRef(false);

  const load = () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError('');
    getUsers(page, PAGE_SIZE, search.trim() || undefined)
      .then((response) => {
        if (seq !== requestSeq.current) return;
        setUsers(response.data.users || []);
        setTotalUsers(response.data.total || 0);
        setTotalPages(Math.max(1, response.data.total_pages || 1));
      })
      .catch((requestError: any) => {
        if (seq !== requestSeq.current) return;
        setUsers([]);
        setTotalUsers(0);
        setTotalPages(1);
        setError(requestError.response?.data?.error || 'Customers could not be loaded. Please try again.');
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="mt-1 text-sm text-gray-500">Customer identity and contact details. Orders and payment history remain on the Orders page.</p>
        </div>
        <span className="text-sm text-gray-500">{totalUsers.toLocaleString('en-IN')} total</span>
      </div>

      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          aria-label="Search customers"
          className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
          placeholder="Search by ID, name, phone, or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="table-header">Customer ID</th>
              <th className="table-header">Phone</th>
              <th className="table-header">Email</th>
              <th className="table-header">Name</th>
              <th className="table-header">Joined</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="table-cell text-center py-8">
                <div className="flex items-center justify-center gap-2 text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading customers...
                </div>
              </td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={5} className="table-cell text-center text-gray-400 py-8">{search.trim() ? 'No customers match this search' : 'No customers found'}</td></tr>
            ) : users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="table-cell font-mono text-xs" title={user.id}>{user.id?.slice(0, 8) || '—'}</td>
                <td className="table-cell font-medium">{user.phone || '—'}</td>
                <td className="table-cell text-sm break-all">{user.email || '—'}</td>
                <td className="table-cell">{user.name || '—'}</td>
                <td className="table-cell text-xs">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {user.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalUsers > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
          <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalUsers)} of {totalUsers} customers</span>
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
