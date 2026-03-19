// Shared TypeScript interfaces dựa trên DB schema của backend

export interface Role {
  id: number;
  role_name: string;
  description?: string;
}

export interface Zone {
  id: number;
  zone_name: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface User {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  role?: Role;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
}

export interface Device {
  id: string;
  mac_address: string;
  device_name: string;
  zone?: Zone;
  status: 'ONLINE' | 'OFFLINE';
}

export interface AccessLog {
  _id: string;
  user_id: string;
  device_id: string;
  zone_id: number;
  status: 'GRANTED' | 'DENIED';
  deny_reason?: string;
  risk_assessment?: {
    risk_score: number;
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
    factors: { type: string; score: number; detail?: string }[];
  };
  createdAt: string;
}

export interface AccessRule {
  id: number;
  zone: Zone;
  role: Role;
  allowed_days: string;
  start_time: string;
  end_time: string;
}
