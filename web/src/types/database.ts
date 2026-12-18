export type UserRole = 'customer' | 'mechanic' | 'admin';

export type JobStatus = 
  | 'checked_in'
  | 'inspection'
  | 'awaiting_approval'
  | 'in_progress'
  | 'quality_check'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type EstimateItemStatus = 'pending' | 'approved' | 'declined';
export type MediaType = 'photo' | 'video';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone?: string;
  email: string;
  avatar_url?: string;
  garage_id?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  experience?: string;
  specialization?: string;
  service_center_details?: string;
  approval_status?: 'pending' | 'approved' | 'rejected';
  is_active?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Garage {
  id: string;
  name: string;
  address: string;
  city?: string;
  state?: string;
  postal_code?: string;
  phone: string;
  email?: string;
  rating_avg: number;
  rating_count: number;
  total_bays: number;
  services_offered?: string[];
  operating_hours?: string;
  latitude?: number;
  longitude?: number;
  image_url?: string;
  is_active?: boolean;
  distance_km?: number | null;
  created_at: string;
}

export interface CustomerLocationState {
  latitude: number | null;
  longitude: number | null;
  city: string;
  area: string;
  state: string;
  postalCode?: string;
  formattedAddress: string;
  source: 'gps' | 'manual' | 'none';
  permissionDenied?: boolean;
}

export interface Technician {
  id: string;
  garage_id: string;
  profile_id?: string;
  name: string;
  specialization: string;
  phone?: string;
  avatar_url?: string;
  rating_avg: number;
  rating_count: number;
  is_active: boolean;
  created_at: string;
}

export interface Vehicle {
  id: string;
  customer_id: string;
  vin?: string;
  license_plate: string;
  make: string;
  model: string;
  year: number;
  color?: string;
  mileage?: number;
  fuel_type?: string;
  vehicle_type?: string;
  insurance_details?: string;
  image_url?: string;
  created_at: string;
}

export interface Job {
  id: string;
  job_number: string;
  customer_id: string;
  vehicle_id: string;
  garage_id: string;
  technician_id?: string;
  bay_number: string;
  status: JobStatus;
  current_stage_notes?: string;
  intake_mileage?: number;
  customer_concern?: string;
  total_estimate: number;
  total_actual: number;
  booking_date?: string;
  booking_reference?: string;
  preferred_time?: string;
  estimated_completion?: string;
  service_type?: string;
  payment_status?: 'unpaid' | 'paid' | 'refunded';
  paid_amount?: number;
  paid_at?: string;
  created_at: string;
  updated_at: string;

  // Joined relations for convenience
  customer?: Profile;
  vehicle?: Vehicle;
  garage?: Garage;
  technician?: Technician;
  estimate_items?: EstimateItem[];
  media?: MediaItem[];
  events?: JobEvent[];
  rating?: Rating;
}

export interface EstimateItem {
  id: string;
  job_id: string;
  name: string;
  reason?: string;
  part_cost: number;
  labor_cost: number;
  quantity?: number;
  tax_amount?: number;
  revision_number?: number;
  total_cost: number;
  status: EstimateItemStatus;
  customer_comment?: string;
  approved_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface AnnotationItem {
  id: string;
  type: 'circle' | 'arrow' | 'rectangle' | 'pen';
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  color: string;
  label?: string;
  points?: { x: number; y: number }[];
  endX?: number;
  endY?: number;
}

export interface MediaItem {
  id: string;
  job_id: string;
  estimate_item_id?: string;
  uploader_id?: string;
  uploader_name?: string;
  media_type: MediaType;
  url: string;
  original_url?: string;
  annotated_url?: string;
  thumbnail_url?: string;
  caption?: string;
  annotations?: AnnotationItem[];
  created_at: string;
}

export interface JobEvent {
  id: string;
  job_id: string;
  actor_id?: string;
  actor_name?: string;
  event_type: 'status_change' | 'estimate_added' | 'estimate_decision' | 'media_uploaded' | 'note_added' | 'rating_submitted';
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface Rating {
  id: string;
  job_id: string;
  customer_id: string;
  technician_id: string;
  garage_id: string;
  score: number;
  quality_score?: number;
  communication_score?: number;
  transparency_score?: number;
  comment?: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  job_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  body: string;
  attachment_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface DbNotification {
  id: string;
  user_id?: string;
  job_id?: string;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id?: string;
  admin_name: string;
  action: string;
  target_id?: string;
  details?: string;
  created_at: string;
}

export interface ServiceBay {
  id: string;
  garage_id: string;
  bay_name: string;
  bay_type: string;
  status: 'available' | 'occupied' | 'maintenance';
  assigned_job_id?: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  job_id: string;
  customer_id: string;
  garage_id: string;
  amount: number;
  method: string;
  transaction_ref: string;
  status: 'pending' | 'paid' | 'refunded';
  created_at: string;
}

export interface NotificationLog {
  id: string;
  job_id: string;
  channel: 'sms' | 'in_app';
  recipient_name: string;
  recipient_phone?: string;
  title: string;
  message: string;
  status: 'sent' | 'simulated' | 'failed';
  provider: 'twilio' | 'demo_hub';
  read: boolean;
  created_at: string;
}

export const STAGE_CONFIG: Record<JobStatus, { label: string; stepIndex: number; color: string; description: string }> = {
  checked_in: {
    label: 'Checked In',
    stepIndex: 1,
    color: '#3B82F6', // Blue
    description: 'Vehicle received and staged at bay',
  },
  inspection: {
    label: 'Inspection',
    stepIndex: 2,
    color: '#8B5CF6', // Purple
    description: '40-point visual & diagnostic safety check',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    stepIndex: 3,
    color: '#F59E0B', // Amber
    description: 'Pre-work quote awaiting customer decision',
  },
  in_progress: {
    label: 'Repair In Progress',
    stepIndex: 4,
    color: '#06B6D4', // Cyan
    description: 'Approved mechanical repairs & parts replacement',
  },
  quality_check: {
    label: 'Quality Check',
    stepIndex: 5,
    color: '#10B981', // Emerald
    description: 'Final road test, calibration & torque verification',
  },
  ready: {
    label: 'Ready for Pickup',
    stepIndex: 6,
    color: '#22C55E', // Green
    description: 'Work verified complete. Keys & digital receipt ready',
  },
  completed: {
    label: 'Completed & Archived',
    stepIndex: 7,
    color: '#64748B', // Slate
    description: 'Service closed and saved to Vehicle History Vault',
  },
  cancelled: {
    label: 'Cancelled',
    stepIndex: 0,
    color: '#EF4444', // Red
    description: 'Service request cancelled',
  },
};
