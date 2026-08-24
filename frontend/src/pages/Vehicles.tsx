import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import type { VehicleEntry } from '../types';

const pageSize = 4;

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<VehicleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState({ vehicle_number: '', vehicle_type: 'Sedan', driver_name: '', parking_slot: '', purpose: '', status: 'Inside' });

  const loadVehicles = async () => {
    setLoading(true);
    const res = await api.get<VehicleEntry[]>('/vehicles');
    setVehicles(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadVehicles();
  }, []);

  const filtered = useMemo(() => {
    const result = vehicles.filter((vehicle) => {
      const matchesSearch = `${vehicle.vehicle_number} ${vehicle.driver_name} ${vehicle.pass_code}`.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || vehicle.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === 'vehicle') return a.vehicle_number.localeCompare(b.vehicle_number);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.id - a.id;
    });

    return result;
  }, [vehicles, search, statusFilter, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedVehicles = filtered.slice((page - 1) * pageSize, page * pageSize);

  const getStatusClass = (status: string) => {
    const normalized = status.toLowerCase();
    if (normalized === 'inside') return 'approved';
    if (normalized === 'exited') return 'rejected';
    return 'pending';
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.vehicle_number.trim() || !form.driver_name.trim() || !form.purpose.trim()) {
      setValidationError('Vehicle number, driver name, and purpose are required.');
      return;
    }
    setValidationError(null);
    const res = await api.post<VehicleEntry>('/vehicles', form);
    setVehicles((current) => [res.data, ...current]);
    setMessage('Vehicle entry logged locally.');
    setForm({ vehicle_number: '', vehicle_type: 'Sedan', driver_name: '', parking_slot: '', purpose: '', status: 'Inside' });
    setPage(1);
  };

  const updateStatus = async (id: number, status: string) => {
    const res = await api.patch<VehicleEntry>(`/vehicles/${id}`, { status, exit_time: status === 'Exited' ? '10:05 AM' : undefined });
    setVehicles((current) => current.map((vehicle) => (vehicle.id === id ? res.data : vehicle)));
    setMessage(`Vehicle marked as ${status}.`);
  };

  const removeVehicle = async (id: number) => {
    await api.delete(`/vehicles/${id}`);
    setVehicles((current) => current.filter((vehicle) => vehicle.id !== id));
    setMessage('Vehicle entry removed from local demo data.');
  };

  return (
    <div className="page-stack">
      <div className="card">
        <div className="section-header">
          <h3>Vehicle tracking</h3>
          <button className="primary-btn">Log vehicle</button>
        </div>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-number">Vehicle number <span className="required">*</span></label>
            <input id="vehicle-number" required placeholder="Vehicle number" value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-driver">Driver <span className="required">*</span></label>
            <input id="vehicle-driver" placeholder="Driver" value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-slot">Parking slot</label>
            <input id="vehicle-slot" placeholder="Parking slot" value={form.parking_slot} onChange={(e) => setForm({ ...form, parking_slot: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-purpose">Purpose <span className="required">*</span></label>
            <input id="vehicle-purpose" placeholder="Purpose" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-type">Vehicle type</label>
            <select id="vehicle-type" value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Truck">Truck</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="vehicle-status">Status</label>
            <select id="vehicle-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Inside">Inside</option>
              <option value="Exited">Exited</option>
            </select>
          </div>
          <button className="primary-btn" type="submit">Save vehicle</button>
        </form>
        {validationError && <p className="error-card">{validationError}</p>}
        {message && <p className="success-text">{message}</p>}
      </div>

      <div className="card">
        <div className="toolbar-row">
          <input placeholder="Search vehicles" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="all">All statuses</option>
            <option value="inside">Inside</option>
            <option value="exited">Exited</option>
          </select>
          <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
            <option value="latest">Latest</option>
            <option value="vehicle">Vehicle</option>
            <option value="status">Status</option>
          </select>
        </div>
        {loading ? <p className="muted">Loading vehicle records…</p> : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pass</th><th>Vehicle</th><th>Driver</th><th>Status</th><th>Slot</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedVehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td>{vehicle.pass_code}</td>
                    <td>{vehicle.vehicle_number}</td>
                    <td>{vehicle.driver_name}</td>
                    <td><span className={`status-badge ${getStatusClass(vehicle.status)}`}>{vehicle.status}</span></td>
                    <td>{vehicle.parking_slot ?? '—'}</td>
                    <td>
                      <div className="action-group">
                        <button className="ghost-btn" onClick={() => void updateStatus(vehicle.id, 'Inside')}>Enter</button>
                        <button className="ghost-btn" onClick={() => void updateStatus(vehicle.id, 'Exited')}>Exit</button>
                        <button className="ghost-btn" onClick={() => void removeVehicle(vehicle.id)}>Delete</button>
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
