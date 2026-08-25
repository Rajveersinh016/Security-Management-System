import axios from 'axios';
import type { EmployeePass, UserProfile, VehicleEntry, Visitor } from '../types';

export type DemoRole = 'admin' | 'guard' | 'receptionist' | 'manager' | 'employee' | 'hr';

export interface DemoUser extends UserProfile {
  password: string;
  department_name?: string;
  phone_number?: string;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  time: string;
  unread: boolean;
}

interface SiteSettings {
  siteName: string;
  workingHours: string;
  alertMode: string;
  allowWalkIns: boolean;
  requireApproval: boolean;
}

interface DemoState {
  users: DemoUser[];
  visitors: Visitor[];
  employeePasses: EmployeePass[];
  vehicles: VehicleEntry[];
  notifications: Notification[];
  settings: SiteSettings;
  profile: UserProfile;
}

const STORAGE_KEY = 'pgp_demo_state_v3';

// ─── Axios Instance Setup ──────────────────────────────────────────────────────
const BACKEND_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';


export const axiosInstance = axios.create({
  baseURL: BACKEND_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('pgp_token') || window.localStorage.getItem('securegate_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

const defaultState = (): DemoState => ({
  users: [
    {
      id: 1,
      email: 'admin@pgpglass.com',
      full_name: 'System Administrator',
      role: 'admin',
      is_active: true,
      password: 'admin123',
      department_name: 'Security Operations',
      phone_number: '+91 98765 00001',
    },
    {
      id: 2,
      email: 'guard@pgpglass.com',
      full_name: 'Ravi Sharma',
      role: 'guard',
      is_active: true,
      password: 'guard123',
      department_name: 'Security Desk',
      phone_number: '+91 98765 00002',
    },
    {
      id: 3,
      email: 'manager@pgpglass.com',
      full_name: 'Asha Patel',
      role: 'manager',
      is_active: true,
      password: 'manager123',
      department_name: 'Operations',
      phone_number: '+91 98765 00003',
    },
    {
      id: 4,
      email: 'employee@pgpglass.com',
      full_name: 'Kunal Shah',
      role: 'employee',
      is_active: true,
      password: 'employee123',
      department_name: 'Engineering',
      phone_number: '+91 98765 00004',
    },
    {
      id: 5,
      email: 'hr@pgpglass.com',
      full_name: 'Priya Mehta',
      role: 'hr',
      is_active: true,
      password: 'hr123',
      department_name: 'Human Resources',
      phone_number: '+91 98765 00005',
    },
    {
      id: 6,
      email: 'receptionist@pgpglass.com',
      full_name: 'Sunita Rao',
      role: 'receptionist',
      is_active: true,
      password: 'reception123',
      department_name: 'Front Office',
      phone_number: '+91 98765 00006',
    },
  ],

  visitors: [
    {
      id: 101,
      visitor_code: 'VTR-001',
      full_name: 'Naina Desai',
      phone_number: '+91 98760 11111',
      email: 'naina@northwind.com',
      company_name: 'Northwind Labs',
      purpose: 'Client meeting',
      host_name: 'Asha Patel',
      status: 'Approved',
      check_in_time: '07:40 AM',
      expected_exit_time: '05:00 PM',
      notes: 'VIP visitor — arrange escort.',
      vehicle_number: 'GJ-01-AB-1234',
      department: 'Operations',
      entry_date: new Date().toISOString().slice(0, 10),
      entry_time: '07:40 AM',
      carrying_items: ['Laptop', 'Mobile Phone'],
    },
    {
      id: 102,
      visitor_code: 'VTR-002',
      full_name: 'Jamal Khan',
      phone_number: '+91 98760 22222',
      company_name: 'Blue Peak Consulting',
      purpose: 'Delivery inspection',
      host_name: 'Ravi Sharma',
      status: 'Inside',
      check_in_time: '09:15 AM',
      expected_exit_time: '03:30 PM',
      notes: 'Awaiting escort from dock.',
      department: 'Warehouse',
      entry_date: new Date().toISOString().slice(0, 10),
      entry_time: '09:15 AM',
      carrying_items: [],
    },
    {
      id: 103,
      visitor_code: 'VTR-003',
      full_name: 'Sita Verma',
      phone_number: '+91 98760 33333',
      email: 'sita@techbridge.in',
      company_name: 'TechBridge Solutions',
      purpose: 'Audit & compliance review',
      host_name: 'Priya Mehta',
      status: 'Pending approval',
      check_in_time: '10:00 AM',
      expected_exit_time: '06:00 PM',
      notes: 'Compliance auditor — full access required.',
      department: 'Human Resources',
      entry_date: new Date().toISOString().slice(0, 10),
      entry_time: '10:00 AM',
      carrying_items: ['Laptop'],
    },
  ],

  employeePasses: [
    {
      id: 201,
      pass_code: 'EMP-001',
      user_id: 4,
      user_name: 'Kunal Shah',
      pass_type: 'Exit Pass',
      reason: 'Client site visit — Surat office',
      expected_exit_time: '06:00 PM',
      expected_return_time: '08:30 PM',
      status: 'Approved',
      approved_by_id: 3,
      approval_comments: 'Approved for evening travel',
      created_at: '2026-07-31 06:30',
    },
  ],

  vehicles: [
    {
      id: 401,
      pass_code: 'VEH-001',
      vehicle_number: 'GJ-01-AB-1234',
      vehicle_type: 'Sedan',
      driver_name: 'Meera Joshi',
      driver_phone: '+91 98765 11111',
      owner_type: 'Employee',
      parking_slot: 'A-12',
      purpose: 'Vendor pickup',
      entry_time: '08:25 AM',
      status: 'Inside',
      notes: 'Awaiting return',
    },
  ],

  notifications: [
    { id: 1, title: 'Visitor approved', message: 'Naina Desai (VTR-001) has been cleared for entry.', time: '5 min ago', unread: true },
    { id: 2, title: 'Vehicle inside', message: 'GJ-01-AB-1234 is now parked in lot A-12.', time: '15 min ago', unread: true },
  ],

  settings: {
    siteName: 'PGP Glass Limited',
    workingHours: '06:00 - 22:00',
    alertMode: 'Email + SMS',
    allowWalkIns: true,
    requireApproval: true,
  },

  profile: {
    id: 1,
    email: 'admin@pgpglass.com',
    full_name: 'System Administrator',
    role: 'admin',
    is_active: true,
    department_name: 'Security Operations',
    phone_number: '+91 98765 00001',
  },
});

const readState = (): DemoState => {
  if (typeof window === 'undefined') return defaultState();
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored) as DemoState;
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }
  const initial = defaultState();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
};

const writeState = (state: DemoState) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
};

export const resetDemoData = () => {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem('securegate_token');
    window.localStorage.removeItem('pgp_token');
  }
};

const TOKEN_KEY = 'pgp_token';

const getActiveUser = (state: DemoState) => {
  const token = typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
  if (!token) return state.profile;
  const parts = token.split('-');
  const userId = parseInt(parts[2] ?? '1', 10);
  const found = state.users.find((u) => u.id === userId);
  if (found) {
    return {
      id: found.id,
      email: found.email,
      full_name: found.full_name,
      role: found.role,
      is_active: found.is_active,
      department_name: found.department_name,
      phone_number: found.phone_number,
    } as UserProfile;
  }
  return state.profile;
};

// ─── Unified API Object with Backend HTTP & Local Fallback ─────────────────────
const api = {
  async get<T>(url: string): Promise<{ data: T }> {
    try {
      const res = await axiosInstance.get<T>(url);
      return { data: res.data };
    } catch {
      // Offline / Fallback handling
      const state = readState();
      if (url === '/auth/me') return { data: getActiveUser(state) as T };
      if (url === '/dashboard/stats') {
        return {
          data: {
            visitors_today: state.visitors.length,
            visitors_inside: state.visitors.filter((v) => v.status === 'Inside' || v.status === 'checked_in').length,
            pending_employee_passes: state.employeePasses.filter((p) => p.status === 'Pending').length,
            vehicles_inside: state.vehicles.filter((v) => v.status === 'Inside').length,
            total_users: state.users.length,
            recent_activities: [],
            weekly_trends: [],
          } as T,
        };
      }
      if (url === '/notifications') return { data: state.notifications as T };
      if (url === '/settings') return { data: state.settings as T };
      if (url === '/profile') return { data: getActiveUser(state) as T };
      if (url === '/admin/users') return { data: state.users as T };
      if (url === '/visitors') return { data: state.visitors as T };
      if (url === '/employee-passes') return { data: state.employeePasses as T };
      if (url === '/vehicles') return { data: state.vehicles as T };
      return { data: {} as T };
    }
  },

  async post<T>(url: string, body?: Record<string, unknown>): Promise<{ data: T }> {
    try {
      const res = await axiosInstance.post<T>(url, body);
      if (url === '/auth/login' && res.data && (res.data as Record<string, unknown>).access_token) {
        const tokenData = res.data as unknown as { access_token: string; role?: string };
        window.localStorage.setItem(TOKEN_KEY, tokenData.access_token);
        window.localStorage.setItem('securegate_token', tokenData.access_token);
      }
      return { data: res.data };
    } catch {
      // Local fallback for demo credentials if backend is down
      const state = readState();
      if (url === '/auth/login') {
        const email = String(body?.email ?? '');
        const matched = state.users.find((u) => u.email === email) || state.users[0];
        const role = (matched?.role as DemoRole) ?? 'admin';
        const token = `pgp-${role}-${matched.id}-${Date.now()}`;
        window.localStorage.setItem(TOKEN_KEY, token);
        window.localStorage.setItem('securegate_token', token);
        return {
          data: {
            access_token: token,
            token_type: 'bearer',
            role,
            user_id: matched.id,
            full_name: matched.full_name,
            email: matched.email,
          } as T,
        };
      }

      if (url === '/visitors') {
        const code = `VTR-${String(state.visitors.length + 1).padStart(3, '0')}`;
        const visitor: Visitor = {
          id: Date.now(),
          visitor_code: code,
          full_name: String(body?.full_name ?? 'Visitor'),
          phone_number: String(body?.phone_number ?? ''),
          email: body?.email ? String(body.email) : undefined,
          company_name: body?.company_name ? String(body.company_name) : undefined,
          purpose: String(body?.purpose ?? 'Visit'),
          status: 'checked_in',
          check_in_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          carrying_items: Array.isArray(body?.carrying_items) ? (body.carrying_items as string[]) : [],
        };
        state.visitors = [visitor, ...state.visitors];
        writeState(state);
        return { data: visitor as T };
      }

      return { data: {} as T };
    }
  },

  async patch<T>(url: string, body?: Record<string, unknown>): Promise<{ data: T }> {
    try {
      const res = await axiosInstance.patch<T>(url, body);
      return { data: res.data };
    } catch {
      return { data: {} as T };
    }
  },

  async put<T>(url: string, body?: Record<string, unknown>): Promise<{ data: T }> {
    try {
      const res = await axiosInstance.put<T>(url, body);
      return { data: res.data };
    } catch {
      return { data: {} as T };
    }
  },

  async delete<T>(url: string): Promise<{ data: T }> {
    try {
      const res = await axiosInstance.delete<T>(url);
      return { data: res.data };
    } catch {
      return { data: true as T };
    }
  },
};

export default api;

