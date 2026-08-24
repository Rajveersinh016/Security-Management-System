import { useEffect, useMemo, useState } from 'react';
import CameraCapture from '../components/CameraCapture';
import PassPreview from '../components/PassPreview';
import PhotoPreview from '../components/PhotoPreview';
import PrintPass from '../components/PrintPass';
import api from '../services/api';
import type { Visitor } from '../types';

const pageSize = 4;

interface VisitorFormState {
  full_name: string;
  company_name: string;
  purpose: string;
  host_name: string;
  phone_number: string;
  email: string;
  status: string;
  id_proof: string;
  vehicle_number: string;
  department: string;
  entry_date: string;
  entry_time: string;
  carrying_items: string[];
}

const createInitialForm = (): VisitorFormState => {
  const now = new Date();
  return {
    full_name: '',
    company_name: '',
    purpose: '',
    host_name: '',
    phone_number: '',
    email: '',
    status: 'Pending approval',
    id_proof: '',
    vehicle_number: '',
    department: '',
    entry_date: now.toISOString().slice(0, 10),
    entry_time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    carrying_items: [],
  };
};

export default function Visitors() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState<VisitorFormState>(createInitialForm);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [previewVisitor, setPreviewVisitor] = useState<Visitor | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const loadVisitors = async () => {
    setLoading(true);
    const res = await api.get<Visitor[]>('/visitors');
    setVisitors(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadVisitors();
  }, []);

  const filtered = useMemo(() => {
    const result = visitors.filter((visitor) => {
      const matchesSearch = `${visitor.full_name} ${visitor.company_name ?? ''} ${visitor.visitor_code}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || visitor.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === 'name') return a.full_name.localeCompare(b.full_name);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.id - a.id;
    });

    return result;
  }, [visitors, search, statusFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedVisitors = filtered.slice((page - 1) * pageSize, page * pageSize);

  const getStatusClass = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized.includes('approved') || normalized.includes('inside')) return 'approved';
    if (normalized.includes('pending')) return 'pending';
    return 'rejected';
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.full_name.trim() || !form.phone_number.trim() || !form.purpose.trim() || !form.host_name.trim()) {
      setValidationError('Please complete the required visitor fields before saving.');
      return;
    }
    setValidationError(null);
    const payload = {
      ...form,
      photo_data: capturedPhoto ?? undefined,
      pass_number: `PASS-${Date.now()}`,
      qr_code: `QR-${Date.now()}`,
    };
    const res = await api.post<Visitor>('/visitors', payload);
    setVisitors((current) => [res.data, ...current]);
    setMessage('Visitor registration saved locally.');
    setCapturedPhoto(null);
    setForm(createInitialForm());
    setPreviewVisitor(res.data);
    setIsPreviewOpen(true);
    setPage(1);
  };

  const handlePrintPass = (visitor: Visitor) => {
    setPreviewVisitor(visitor);
    setIsPreviewOpen(true);
    window.setTimeout(() => window.print(), 120);
  };

  const updateStatus = async (id: number, status: string) => {
    const res = await api.patch<Visitor>(`/visitors/${id}`, { status });
    setVisitors((current) => current.map((visitor) => (visitor.id === id ? res.data : visitor)));
    setMessage(`Visitor marked as ${status}.`);
  };

  const removeVisitor = async (id: number) => {
    await api.delete(`/visitors/${id}`);
    setVisitors((current) => current.filter((visitor) => visitor.id !== id));
    setMessage('Visitor removed from local demo data.');
  };

  return (
    <div className="page-stack">
      <div className="card">
        <div className="section-header">
          <h3>Visitor registry</h3>
          <button className="primary-btn">Register visitor</button>
        </div>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-name">Full name <span className="required">*</span></label>
            <input id="visitor-name" required placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-company">Company</label>
            <input id="visitor-company" placeholder="Company" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-phone">Phone number <span className="required">*</span></label>
            <input id="visitor-phone" placeholder="Phone number" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-email">Email</label>
            <input id="visitor-email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-purpose">Purpose <span className="required">*</span></label>
            <input id="visitor-purpose" placeholder="Purpose" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-host">Host <span className="required">*</span></label>
            <input id="visitor-host" placeholder="Host" value={form.host_name} onChange={(e) => setForm({ ...form, host_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-department">Department</label>
            <input id="visitor-department" placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-vehicle">Vehicle number</label>
            <input id="visitor-vehicle" placeholder="Vehicle number" value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-proof">ID proof</label>
            <input id="visitor-proof" placeholder="ID proof" value={form.id_proof} onChange={(e) => setForm({ ...form, id_proof: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-date">Entry date</label>
            <input id="visitor-date" type="date" value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-time">Entry time</label>
            <input id="visitor-time" type="time" value={form.entry_time} onChange={(e) => setForm({ ...form, entry_time: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="visitor-status">Status</label>
            <select id="visitor-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Pending approval">Pending approval</option>
              <option value="Approved">Approved</option>
              <option value="Inside">Inside</option>
              <option value="Checked out">Checked out</option>
            </select>
          </div>
          <div className="checkbox-group" style={{ gridColumn: '1 / -1', display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <strong>Visitor Carrying Items:</strong>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input 
                type="checkbox" 
                checked={form.carrying_items.includes('Laptop')}
                onChange={(e) => {
                  const items = e.target.checked 
                    ? [...form.carrying_items, 'Laptop'] 
                    : form.carrying_items.filter(i => i !== 'Laptop');
                  setForm({ ...form, carrying_items: items });
                }}
              /> Laptop
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input 
                type="checkbox" 
                checked={form.carrying_items.includes('Mobile Phone')}
                onChange={(e) => {
                  const items = e.target.checked 
                    ? [...form.carrying_items, 'Mobile Phone'] 
                    : form.carrying_items.filter(i => i !== 'Mobile Phone');
                  setForm({ ...form, carrying_items: items });
                }}
              /> Mobile Phone
            </label>
          </div>
          <div className="camera-section">
            <label className="section-label">Visitor photograph</label>
            <CameraCapture onCapture={setCapturedPhoto} initialPhoto={capturedPhoto} />
            {capturedPhoto && <div className="photo-inline"><PhotoPreview photo={capturedPhoto} alt="Captured visitor" /></div>}
          </div>
          <button className="primary-btn" type="submit">Save visitor</button>
        </form>
        {validationError && <p className="error-card">{validationError}</p>}
        {message && <p className="success-text">{message}</p>}
      </div>

      <div className="card">
        <div className="toolbar-row">
          <input placeholder="Search visitors" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="all">All statuses</option>
            <option value="pending approval">Pending approval</option>
            <option value="approved">Approved</option>
            <option value="inside">Inside</option>
            <option value="checked out">Checked out</option>
          </select>
          <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
            <option value="latest">Latest</option>
            <option value="name">Name</option>
            <option value="status">Status</option>
          </select>
        </div>
        {loading ? <p className="muted">Loading visitor data…</p> : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th><th>Code</th><th>Name</th><th>Company</th><th>Status</th><th>Host</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedVisitors.map((visitor) => (
                  <tr key={visitor.id}>
                    <td><PhotoPreview photo={visitor.photo_data ?? null} alt={visitor.full_name} /></td>
                    <td>{visitor.visitor_code}</td>
                    <td>{visitor.full_name}</td>
                    <td>{visitor.company_name ?? '—'}</td>
                    <td><span className={`status-badge ${getStatusClass(visitor.status)}`}>{visitor.status}</span></td>
                    <td>{visitor.host_name ?? '—'}</td>
                    <td>
                      <div className="action-group">
                        <button className="ghost-btn" onClick={() => {
                          setPreviewVisitor(visitor);
                          setIsPreviewOpen(true);
                        }}>Preview</button>
                        <button className="ghost-btn" onClick={() => handlePrintPass(visitor)}>Print</button>
                        <button className="ghost-btn" onClick={() => void updateStatus(visitor.id, 'Approved')}>Approve</button>
                        <button className="ghost-btn" onClick={() => void updateStatus(visitor.id, 'Inside')}>Check in</button>
                        <button className="ghost-btn" onClick={() => void updateStatus(visitor.id, 'Checked out')}>Check out</button>
                        <button className="ghost-btn" onClick={() => void removeVisitor(visitor.id)}>Delete</button>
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
      <PassPreview visitor={previewVisitor} isOpen={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} />
      <PrintPass visitor={previewVisitor} />
    </div>
  );
}
