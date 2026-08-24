import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';

interface DemoUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
}

const pageSize = 4;

export default function Admin() {
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState({ full_name: '', email: '', role: 'employee', password: 'demo123' });

  const loadUsers = async () => {
    setLoading(true);
    const res = await api.get<DemoUser[]>('/admin/users');
    setUsers(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filtered = useMemo(() => {
    return users.filter((user) => `${user.full_name} ${user.email} ${user.role}`.toLowerCase().includes(search.toLowerCase()));
  }, [users, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedUsers = filtered.slice((page - 1) * pageSize, page * pageSize);

  const getStatusClass = (isActive: boolean) => (isActive ? 'approved' : 'rejected');

  const createUser = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      setValidationError('Full name and email are required.');
      return;
    }
    setValidationError(null);
    const res = await api.post<DemoUser>('/admin/users', form);
    setUsers((current) => [res.data, ...current]);
    setMessage('User created locally.');
    setForm({ full_name: '', email: '', role: 'employee', password: 'demo123' });
    setPage(1);
  };

  const toggleStatus = async (id: number, is_active: boolean) => {
    const res = await api.patch<DemoUser>(`/admin/users/${id}`, { is_active });
    setUsers((current) => current.map((user) => (user.id === id ? res.data : user)));
    setMessage(`User status updated to ${is_active ? 'active' : 'inactive'}.`);
  };

  const removeUser = async (id: number) => {
    await api.delete(`/admin/users/${id}`);
    setUsers((current) => current.filter((user) => user.id !== id));
    setMessage('User removed from local demo data.');
  };

  const uploadDemoFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const res = await api.post<{ fileName: string }>('/uploads', { fileName: file.name });
    setMessage(`File ${res.data.fileName} uploaded in demo mode.`);
  };

  return (
    <div className="page-stack">
      <div className="card">
        <div className="section-header">
          <h3>User administration</h3>
          <button className="primary-btn">Create user</button>
        </div>
        <form className="form-grid" onSubmit={createUser}>
          <div className="field-group">
            <label className="field-label" htmlFor="admin-name">Full name <span className="required">*</span></label>
            <input id="admin-name" required placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="admin-email">Email <span className="required">*</span></label>
            <input id="admin-email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="admin-password">Password</label>
            <input id="admin-password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="admin-role">Role</label>
            <select id="admin-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="employee">Employee</option>
              <option value="guard">Guard</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button className="primary-btn" type="submit">Save user</button>
        </form>
        {validationError && <p className="error-card">{validationError}</p>}
        {message && <p className="success-text">{message}</p>}
      </div>

      <div className="card">
        <div className="toolbar-row">
          <input placeholder="Search users" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <label className="upload-label">
            <span>Upload demo file</span>
            <input type="file" onChange={uploadDemoFile} />
          </label>
        </div>
        {loading ? <p className="muted">Loading administration data…</p> : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td><span className={`status-badge ${getStatusClass(user.is_active)}`}>{user.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div className="action-group">
                        <button className="ghost-btn" onClick={() => void toggleStatus(user.id, !user.is_active)}>{user.is_active ? 'Deactivate' : 'Activate'}</button>
                        <button className="ghost-btn" onClick={() => void removeUser(user.id)}>Delete</button>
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
