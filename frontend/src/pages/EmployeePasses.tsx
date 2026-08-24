import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import type { EmployeePass } from '../types';

const pageSize = 4;

export default function EmployeePasses() {
  const [passes, setPasses] = useState<EmployeePass[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState({ user_name: '', reason: '', pass_type: 'Exit Pass', status: 'Pending' });

  const loadPasses = async () => {
    setLoading(true);
    const res = await api.get<EmployeePass[]>('/employee-passes');
    setPasses(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadPasses();
  }, []);

  const filtered = useMemo(() => {
    const result = passes.filter((pass) => {
      const matchesSearch = `${pass.pass_code} ${pass.user_name ?? ''} ${pass.reason}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || pass.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === 'name') return (a.user_name ?? '').localeCompare(b.user_name ?? '');
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.id - a.id;
    });

    return result;
  }, [passes, search, statusFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedPasses = filtered.slice((page - 1) * pageSize, page * pageSize);

  const getStatusClass = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized === 'approved') return 'approved';
    if (normalized === 'pending') return 'pending';
    return 'rejected';
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.user_name.trim() || !form.reason.trim()) {
      setValidationError('Employee name and reason are required.');
      return;
    }
    setValidationError(null);
    const res = await api.post<EmployeePass>('/employee-passes', form);
    setPasses((current) => [res.data, ...current]);
    setMessage('Employee pass created locally.');
    setForm({ user_name: '', reason: '', pass_type: 'Exit Pass', status: 'Pending' });
    setPage(1);
  };

  const updateStatus = async (id: number, status: string) => {
    const res = await api.patch<EmployeePass>(`/employee-passes/${id}`, { status, approval_comments: 'Updated in demo mode.' });
    setPasses((current) => current.map((pass) => (pass.id === id ? res.data : pass)));
    setMessage(`Pass updated to ${status}.`);
  };

  const removePass = async (id: number) => {
    await api.delete(`/employee-passes/${id}`);
    setPasses((current) => current.filter((pass) => pass.id !== id));
    setMessage('Pass removed from local demo data.');
  };

  return (
    <div className="page-stack">
      <div className="card">
        <div className="section-header">
          <h3>Employee exit passes</h3>
          <button className="primary-btn">New request</button>
        </div>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="pass-name">Employee name <span className="required">*</span></label>
            <input id="pass-name" required placeholder="Employee name" value={form.user_name} onChange={(e) => setForm({ ...form, user_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="pass-reason">Reason <span className="required">*</span></label>
            <input id="pass-reason" placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="pass-type">Pass type</label>
            <select id="pass-type" value={form.pass_type} onChange={(e) => setForm({ ...form, pass_type: e.target.value })}>
              <option value="Exit Pass">Exit Pass</option>
              <option value="Overnight Pass">Overnight Pass</option>
              <option value="Visitor Escort">Visitor Escort</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="pass-status">Status</label>
            <select id="pass-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <button className="primary-btn" type="submit">Save pass</button>
        </form>
        {validationError && <p className="error-card">{validationError}</p>}
        {message && <p className="success-text">{message}</p>}
      </div>

      <div className="card">
        <div className="toolbar-row">
          <input placeholder="Search passes" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
            <option value="latest">Latest</option>
            <option value="name">Employee</option>
            <option value="status">Status</option>
          </select>
        </div>
        {loading ? <p className="muted">Loading passes…</p> : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pass</th><th>Employee</th><th>Status</th><th>Reason</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedPasses.map((pass) => (
                  <tr key={pass.id}>
                    <td>{pass.pass_code}</td>
                    <td>{pass.user_name ?? '—'}</td>
                    <td><span className={`status-badge ${getStatusClass(pass.status)}`}>{pass.status}</span></td>
                    <td>{pass.reason}</td>
                    <td>
                      <div className="action-group">
                        <button className="ghost-btn" onClick={() => void updateStatus(pass.id, 'Approved')}>Approve</button>
                        <button className="ghost-btn" onClick={() => void updateStatus(pass.id, 'Pending')}>Pending</button>
                        <button className="ghost-btn" onClick={() => void removePass(pass.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination-row">
              <button className="ghost-btn" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span>Page {page} of {pageCount}</span>
              <button className="ghost-btn" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
