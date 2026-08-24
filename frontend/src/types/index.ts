export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: string;
  department_id?: number;
  department_name?: string;
  phone_number?: string;
  is_active: boolean;
}

export interface DashboardStats {
  visitors_today: number;
  visitors_inside: number;
  pending_employee_passes: number;
  vehicles_inside: number;
  total_users: number;
  recent_activities: Array<{
    id: number;
    user_email?: string;
    action: string;
    details?: string;
    time: string;
  }>;
  weekly_trends: Array<{ day: string; visitors: number }>;
}

export interface Visitor {
  id: number;
  visitor_code: string;
  full_name: string;
  phone_number: string;
  email?: string;
  company_name?: string;
  purpose: string;
  host_name?: string;
  status: string;
  check_in_time: string;
  check_out_time?: string;
  expected_exit_time?: string;
  notes?: string;
  id_proof?: string;
  vehicle_number?: string;
  carrying_items?: string[];
  department?: string;
  entry_date?: string;
  entry_time?: string;
  photo_data?: string;
  pass_number?: string;
  qr_code?: string;
}

export interface EmployeePass {
  id: number;
  pass_code: string;
  user_id: number;
  user_name?: string;
  pass_type: string;
  reason: string;
  expected_exit_time: string;
  expected_return_time?: string;
  actual_exit_time?: string;
  actual_return_time?: string;
  status: string;
  approved_by_id?: number;
  approval_comments?: string;
  created_at: string;
}

export interface VehicleEntry {
  id: number;
  pass_code: string;
  vehicle_number: string;
  vehicle_type: string;
  driver_name: string;
  driver_phone?: string;
  owner_type: string;
  parking_slot?: string;
  purpose?: string;
  entry_time: string;
  exit_time?: string;
  status: string;
  notes?: string;
}
