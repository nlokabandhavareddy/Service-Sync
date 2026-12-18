import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminAuditLog,
  ChatMessage,
  DbNotification,
  EstimateItem,
  Garage,
  Job,
  JobEvent,
  JobStatus,
  MediaItem,
  NotificationLog,
  PaymentRecord,
  Profile,
  Rating,
  ServiceBay,
  Technician,
  UserRole,
  Vehicle,
} from '@/types/database';
import {
  DEMO_PROFILES,
  INITIAL_ESTIMATE_ITEMS,
  INITIAL_GARAGES,
  INITIAL_JOBS,
  INITIAL_JOB_EVENTS,
  INITIAL_MEDIA,
  INITIAL_RATINGS,
  INITIAL_TECHNICIANS,
  INITIAL_VEHICLES,
} from '@/lib/mock-data';
function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
const DB_PATH = process.env.SERVICESYNC_DB_PATH || path.join(DATA_DIR, 'servicesync.db');

const EXTRA_CHENNAI_GARAGES: Garage[] = [
  {
    id: 'a0000000-0000-0000-0000-000000000003',
    name: 'Poonamallee Highway Auto Clinic',
    address: '456 Bangalore Trunk Road, Poonamallee, Chennai, Tamil Nadu 600056',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postal_code: '600056',
    latitude: 13.0473,
    longitude: 80.0945,
    phone: '+91 44 2627 3311',
    email: 'care@poonamalleeauto.in',
    operating_hours: 'Mon-Sat: 8:30 AM - 7:00 PM',
    services_offered: ['General Service', 'Oil Change', 'Tyre Service', 'Brake Service'],
    image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
    rating_avg: 4.7,
    rating_count: 84,
    total_bays: 6,
    is_active: true,
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
  },
  {
    id: 'a0000000-0000-0000-0000-000000000004',
    name: 'Sriperumbudur Express Auto Bay',
    address: 'NH-48 Service Lane, Sriperumbudur, Tamil Nadu 602105',
    city: 'Sriperumbudur',
    state: 'Tamil Nadu',
    postal_code: '602105',
    latitude: 12.9675,
    longitude: 79.9419,
    phone: '+91 44 2716 2090',
    email: 'service@sriperumbudurauto.in',
    operating_hours: 'Mon-Sat: 8:00 AM - 7:00 PM',
    services_offered: ['General Service', 'Oil Change', 'Tyre Service', 'Brake Service'],
    image_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80',
    rating_avg: 4.7,
    rating_count: 62,
    total_bays: 5,
    is_active: true,
    created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
  },
  {
    id: 'a0000000-0000-0000-0000-000000000005',
    name: 'Tambaram Gateway Motors',
    address: '210 GST Road, West Tambaram, Chennai, Tamil Nadu 600045',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postal_code: '600045',
    latitude: 12.9249,
    longitude: 80.1,
    phone: '+91 44 2226 8844',
    email: 'support@tambaramgateway.in',
    operating_hours: 'Mon-Sat: 8:00 AM - 7:30 PM',
    services_offered: ['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
    image_url: 'https://images.unsplash.com/photo-1549317661-bd82d8ce072f?auto=format&fit=crop&w=900&q=80',
    rating_avg: 4.6,
    rating_count: 75,
    total_bays: 6,
    is_active: true,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'a0000000-0000-0000-0000-000000000006',
    name: 'Anna Nagar Precision Auto Care',
    address: 'Plot 42, 2nd Avenue, Anna Nagar, Chennai, Tamil Nadu 600040',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postal_code: '600040',
    latitude: 13.085,
    longitude: 80.2101,
    phone: '+91 44 2621 4401',
    email: 'hello@annanagarprecision.in',
    operating_hours: 'Mon-Sat: 8:30 AM - 7:00 PM',
    services_offered: ['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
    image_url: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=900&q=80',
    rating_avg: 4.8,
    rating_count: 91,
    total_bays: 6,
    is_active: true,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: 'a0000000-0000-0000-0000-000000000007',
    name: 'Velachery Bosch & Multi-Brand Hub',
    address: '112 Velachery Bypass Road, Velachery, Chennai, Tamil Nadu 600042',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postal_code: '600042',
    latitude: 12.9815,
    longitude: 80.218,
    phone: '+91 44 2243 9022',
    email: 'desk@velacherybosch.in',
    operating_hours: 'Mon-Sat: 8:30 AM - 7:00 PM',
    services_offered: ['General Service', 'Engine Repair', 'Electrical Repair', 'Tyre Service'],
    image_url: 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=900&q=80',
    rating_avg: 4.7,
    rating_count: 68,
    total_bays: 6,
    is_active: true,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
];

const INITIAL_SERVICE_BAYS: ServiceBay[] = [
  {
    id: 'sb-0001',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_name: 'Bay 1 (Quick Lube & Tire)',
    bay_type: 'Express Service',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0002',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_name: 'Bay 2 (Diagnostic Lift)',
    bay_type: 'Diagnostics',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0003',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_name: 'Bay 3 (Hydraulic Lift)',
    bay_type: 'Heavy Mechanical',
    status: 'occupied',
    assigned_job_id: 'e0000000-0000-0000-0000-000000000001',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0004',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_name: 'Bay 4 (EV & Hybrid Specialist)',
    bay_type: 'High Voltage EV',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0005',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_name: 'Bay 5 (Alignment Rig)',
    bay_type: 'Wheel & Alignment',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0006',
    garage_id: 'a0000000-0000-0000-0000-000000000002',
    bay_name: 'Bay A1 (Euro Diagnostics)',
    bay_type: 'Diagnostics',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'sb-0007',
    garage_id: 'a0000000-0000-0000-0000-000000000002',
    bay_name: 'Bay A2 (Powertrain Lift)',
    bay_type: 'Heavy Mechanical',
    status: 'available',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
];

let dbInstance: DatabaseSync | null = null;

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function seedAuthAccounts(db: DatabaseSync) {
  const adminUserId = 'c0000000-0000-0000-0000-000000000004';
  const adminEmail =
    process.env.SERVICESYNC_ADMIN_EMAIL || 'n.lokabandhavareddy04@gmail.com';
  const adminFullName = 'Lokabandhava Reddy';
  const adminPassword = process.env.SERVICESYNC_ADMIN_PASSWORD || 'loka@123';

  const demoCredentials: Array<{ userId: string; email: string; password: string }> = [
    {
      userId: 'c0000000-0000-0000-0000-000000000001',
      email: 'alex.rivera@example.com',
      password: process.env.SERVICESYNC_DEMO_CUSTOMER_PASSWORD || 'Customer123!',
    },
    {
      userId: 'c0000000-0000-0000-0000-000000000003',
      email: 'marcus.mechanic@apexautohub.com',
      password: process.env.SERVICESYNC_DEMO_MECHANIC_PASSWORD || 'Mechanic123!',
    },
    { userId: adminUserId, email: adminEmail, password: adminPassword },
  ];

  const stmt = db.prepare(
    'INSERT OR IGNORE INTO auth_accounts (user_id, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const now = new Date().toISOString();
  for (const cred of demoCredentials) {
    const { salt, hash } = hashPassword(cred.password);
    stmt.run(cred.userId, cred.email.toLowerCase(), hash, salt, now);
  }

  // Ensure existing DB files reflect the configured primary admin email & password
  db.prepare('DELETE FROM auth_accounts WHERE email = ? AND user_id <> ?').run(
    adminEmail.toLowerCase(),
    adminUserId
  );
  const adminCred = hashPassword(adminPassword);
  db.prepare(
    'INSERT OR REPLACE INTO auth_accounts (user_id, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(adminUserId, adminEmail.toLowerCase(), adminCred.hash, adminCred.salt, now);

  const adminProfRow = db
    .prepare('SELECT data FROM profiles WHERE id = ?')
    .get(adminUserId) as { data: string } | undefined;
  if (adminProfRow) {
    const adminProf = JSON.parse(adminProfRow.data) as Profile;
    if (adminProf.email !== adminEmail || adminProf.full_name === 'Sarah Jenkins' || !adminProf.full_name) {
      adminProf.email = adminEmail;
      if (adminProf.full_name === 'Sarah Jenkins' || !adminProf.full_name) {
        adminProf.full_name = adminFullName;
      }
      adminProf.updated_at = now;
      db.prepare('UPDATE profiles SET data = ? WHERE id = ?').run(
        JSON.stringify(adminProf),
        adminUserId
      );
    }
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_accounts (
      user_id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS garages (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS technicians (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS estimate_items (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS job_events (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ratings (
      id TEXT PRIMARY KEY,
      job_id TEXT UNIQUE NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS service_bays (
      id TEXT PRIMARY KEY,
      garage_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const seeded = db
    .prepare("SELECT value FROM sync_meta WHERE key = 'seeded'")
    .get() as { value: string } | undefined;

  if (!seeded) {
    seedDatabase(db);
  } else {
    // Ensure new tables/demo accounts exist even on upgraded existing DB files
    seedAuthAccounts(db);
    const bayCount = (db.prepare('SELECT COUNT(*) AS c FROM service_bays').get() as { c: number }).c;
    if (bayCount === 0) {
      const insertBay = db.prepare(
        'INSERT OR IGNORE INTO service_bays (id, garage_id, data, created_at) VALUES (?, ?, ?, ?)'
      );
      for (const b of INITIAL_SERVICE_BAYS) {
        insertBay.run(b.id, b.garage_id, JSON.stringify(b), b.created_at);
      }
    }
    const garageStmt = db.prepare('INSERT OR IGNORE INTO garages (id, data) VALUES (?, ?)');
    for (const g of EXTRA_CHENNAI_GARAGES) {
      garageStmt.run(g.id, JSON.stringify(g));
    }
  }

  dbInstance = db;
  return db;
}

function seedDatabase(db: DatabaseSync) {
  db.exec(`
    DELETE FROM garages;
    DELETE FROM technicians;
    DELETE FROM profiles;
    DELETE FROM vehicles;
    DELETE FROM jobs;
    DELETE FROM estimate_items;
    DELETE FROM media;
    DELETE FROM job_events;
    DELETE FROM ratings;
    DELETE FROM notifications;
    DELETE FROM service_bays;
    DELETE FROM payments;
    DELETE FROM messages;
    DELETE FROM admin_audit_logs;
    DELETE FROM auth_accounts;
    DELETE FROM auth_sessions;
  `);

  const insertSimple = (table: string, rows: Array<{ id: string }>) => {
    const stmt = db.prepare(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`);
    for (const row of rows) {
      stmt.run(row.id, JSON.stringify(row));
    }
  };

  const enrichedInitialGarages: Garage[] = [
    ...INITIAL_GARAGES.map((g, idx) => ({
      ...g,
      city: idx === 0 ? 'Chennai' : 'Chennai',
      state: 'Tamil Nadu',
      postal_code: idx === 0 ? '600001' : '600032',
      latitude: idx === 0 ? 13.0604 : 13.0067,
      longitude: idx === 0 ? 80.2496 : 80.2206,
      operating_hours: 'Mon-Sat: 8:00 AM - 7:30 PM',
      services_offered: ['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
      image_url:
        idx === 0
          ? 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=900&q=80'
          : 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=900&q=80',
      is_active: true,
    })),
    ...EXTRA_CHENNAI_GARAGES,
  ];

  const normalizedDemoProfiles: Profile[] = DEMO_PROFILES.map((p) => ({
    ...p,
    approval_status: 'approved',
    is_active: true,
    city: 'Chennai',
    state: 'Tamil Nadu',
  }));

  insertSimple('garages', enrichedInitialGarages);
  insertSimple('technicians', INITIAL_TECHNICIANS);
  insertSimple('profiles', normalizedDemoProfiles);
  seedAuthAccounts(db);

  const insertVehicle = db.prepare(
    'INSERT OR REPLACE INTO vehicles (id, data, created_at) VALUES (?, ?, ?)'
  );
  for (const v of INITIAL_VEHICLES) {
    insertVehicle.run(v.id, JSON.stringify(v), v.created_at);
  }

  const insertJob = db.prepare(
    'INSERT OR REPLACE INTO jobs (id, data, created_at) VALUES (?, ?, ?)'
  );
  for (const j of INITIAL_JOBS) {
    insertJob.run(j.id, JSON.stringify(j), j.created_at);
  }

  const insertEst = db.prepare(
    'INSERT OR REPLACE INTO estimate_items (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const e of INITIAL_ESTIMATE_ITEMS) {
    insertEst.run(e.id, e.job_id, JSON.stringify(e), e.created_at);
  }

  const insertMedia = db.prepare(
    'INSERT OR REPLACE INTO media (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const m of INITIAL_MEDIA) {
    insertMedia.run(m.id, m.job_id, JSON.stringify(m), m.created_at);
  }

  const insertEvt = db.prepare(
    'INSERT OR REPLACE INTO job_events (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const ev of INITIAL_JOB_EVENTS) {
    insertEvt.run(ev.id, ev.job_id, JSON.stringify(ev), ev.created_at);
  }

  const insertRating = db.prepare(
    'INSERT OR REPLACE INTO ratings (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const r of INITIAL_RATINGS) {
    insertRating.run(r.id, r.job_id, JSON.stringify(r), r.created_at);
  }

  const insertBay = db.prepare(
    'INSERT OR REPLACE INTO service_bays (id, garage_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const b of INITIAL_SERVICE_BAYS) {
    insertBay.run(b.id, b.garage_id, JSON.stringify(b), b.created_at);
  }

  db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('seeded', '1')").run();
  db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('version', '1')").run();
}

function bumpVersion(db: DatabaseSync): number {
  const row = db
    .prepare("SELECT value FROM sync_meta WHERE key = 'version'")
    .get() as { value: string } | undefined;
  const next = (row ? Number(row.value) : 1) + 1;
  db.prepare("INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('version', ?)").run(
    String(next)
  );
  return next;
}

export function getSyncVersion(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM sync_meta WHERE key = 'version'")
    .get() as { value: string } | undefined;
  return row ? Number(row.value) : 1;
}

function readAll<T>(db: DatabaseSync, table: string, orderDesc = false): T[] {
  const sql = orderDesc
    ? `SELECT data FROM ${table} ORDER BY created_at DESC`
    : `SELECT data FROM ${table}`;
  const rows = db.prepare(sql).all() as Array<{ data: string }>;
  return rows.map((r) => JSON.parse(r.data) as T);
}

export interface SyncSnapshot {
  version: number;
  garages: Garage[];
  technicians: Technician[];
  profiles: Profile[];
  vehicles: Vehicle[];
  jobs: Job[];
  estimate_items: EstimateItem[];
  media: MediaItem[];
  job_events: JobEvent[];
  ratings: Rating[];
  notifications: NotificationLog[];
  service_bays: ServiceBay[];
  payments: PaymentRecord[];
  messages: ChatMessage[];
  admin_audit_logs: AdminAuditLog[];
}

export function getFullSnapshot(): SyncSnapshot {
  const db = getDb();
  return {
    version: getSyncVersion(),
    garages: readAll<Garage>(db, 'garages'),
    technicians: readAll<Technician>(db, 'technicians'),
    profiles: readAll<Profile>(db, 'profiles'),
    vehicles: readAll<Vehicle>(db, 'vehicles', true),
    jobs: readAll<Job>(db, 'jobs', true),
    estimate_items: readAll<EstimateItem>(db, 'estimate_items'),
    media: readAll<MediaItem>(db, 'media', true),
    job_events: readAll<JobEvent>(db, 'job_events', true),
    ratings: readAll<Rating>(db, 'ratings', true),
    notifications: readAll<NotificationLog>(db, 'notifications', true),
    service_bays: readAll<ServiceBay>(db, 'service_bays'),
    payments: readAll<PaymentRecord>(db, 'payments', true),
    messages: readAll<ChatMessage>(db, 'messages'),
    admin_audit_logs: readAll<AdminAuditLog>(db, 'admin_audit_logs', true),
  };
}

export function getScopedWorkspace(userId: string, role: UserRole) {
  const snap = getFullSnapshot();
  if (role === 'admin') {
    return snap;
  }

  if (role === 'mechanic') {
    const profile = snap.profiles.find((p) => p.id === userId);
    const myTech = snap.technicians.find(
      (t) =>
        t.profile_id === userId ||
        (profile && t.name.toLowerCase() === profile.full_name.toLowerCase())
    );
    const jobs = myTech ? snap.jobs.filter((j) => j.technician_id === myTech.id) : [];
    const jobIds = new Set(jobs.map((j) => j.id));
    const vehicleIds = new Set(jobs.map((j) => j.vehicle_id));
    return {
      version: snap.version,
      garages: snap.garages.filter((g) => g.is_active !== false),
      technicians: snap.technicians,
      profiles: profile ? [profile] : [],
      vehicles: snap.vehicles.filter((v) => vehicleIds.has(v.id)),
      jobs,
      estimate_items: snap.estimate_items.filter((e) => jobIds.has(e.job_id)),
      media: snap.media.filter((m) => jobIds.has(m.job_id)),
      job_events: snap.job_events.filter((ev) => jobIds.has(ev.job_id)),
      ratings: myTech ? snap.ratings.filter((r) => r.technician_id === myTech.id) : [],
      notifications: snap.notifications.filter(
        (n) =>
          (n as unknown as DbNotification).user_id === userId ||
          (n.job_id && jobIds.has(n.job_id))
      ),
      service_bays: snap.service_bays,
      payments: [],
      messages: snap.messages.filter((m) => jobIds.has(m.job_id)),
      admin_audit_logs: [],
    };
  }

  // Strictly customer-scoped records
  const profile = snap.profiles.find((p) => p.id === userId);
  const vehicles = snap.vehicles.filter((v) => v.customer_id === userId);
  const jobs = snap.jobs.filter((j) => j.customer_id === userId);
  const jobIds = new Set(jobs.map((j) => j.id));
  return {
    version: snap.version,
    garages: snap.garages.filter((g) => g.is_active !== false),
    technicians: snap.technicians,
    profiles: profile ? [profile] : [],
    vehicles,
    jobs,
    estimate_items: snap.estimate_items.filter((e) => jobIds.has(e.job_id)),
    media: snap.media.filter((m) => jobIds.has(m.job_id)),
    job_events: snap.job_events.filter((ev) => jobIds.has(ev.job_id)),
    ratings: snap.ratings.filter((r) => jobIds.has(r.job_id) || r.customer_id === userId),
    notifications: snap.notifications.filter(
      (n) =>
        (n as unknown as DbNotification).user_id === userId ||
        (n.job_id && jobIds.has(n.job_id))
    ),
    service_bays: snap.service_bays,
    payments: snap.payments.filter((p) => p.customer_id === userId),
    messages: snap.messages.filter((m) => jobIds.has(m.job_id)),
    admin_audit_logs: [],
  };
}

function provisionStarterWorkspaceForCustomer(db: DatabaseSync, profile: Profile) {
  const existingVehicles = readAll<Vehicle>(db, 'vehicles').filter(
    (v) => v.customer_id === profile.id
  );
  if (existingVehicles.length > 0) return;

  const now = Date.now();
  const suffix = profile.id.replace(/-/g, '').slice(0, 4).toUpperCase();
  const garages = readAll<Garage>(db, 'garages');
  const primaryGarageId = garages[0]?.id || 'a0000000-0000-0000-0000-000000000001';
  const secondaryGarageId =
    garages.find((g) => g.id === 'a0000000-0000-0000-0000-000000000007')?.id || primaryGarageId;
  const technicians = readAll<Technician>(db, 'technicians');
  const primaryTechId = technicians[0]?.id || 'b0000000-0000-0000-0000-000000000001';

  const v1: Vehicle = {
    id: crypto.randomUUID(),
    customer_id: profile.id,
    license_plate: `KA-01-${suffix.slice(0, 2)}`,
    make: 'BMW',
    model: '330i M-Sport',
    year: 2022,
    color: 'Portimao Blue',
    mileage: 34250,
    fuel_type: 'Petrol',
    vehicle_type: 'Sedan',
    created_at: new Date(now - 86400000 * 10).toISOString(),
  };
  const v2: Vehicle = {
    id: crypto.randomUUID(),
    customer_id: profile.id,
    license_plate: `KA-05-${suffix.slice(2, 4)}`,
    make: 'Tesla',
    model: 'Model 3 Long Range',
    year: 2023,
    color: 'Pearl White',
    mileage: 18900,
    fuel_type: 'Electric',
    vehicle_type: 'Sedan',
    created_at: new Date(now - 86400000 * 6).toISOString(),
  };

  const insertVehicle = db.prepare(
    'INSERT OR REPLACE INTO vehicles (id, data, created_at) VALUES (?, ?, ?)'
  );
  insertVehicle.run(v1.id, JSON.stringify(v1), v1.created_at);
  insertVehicle.run(v2.id, JSON.stringify(v2), v2.created_at);

  const jobActive: Job = {
    id: crypto.randomUUID(),
    job_number: `SS-2026-${suffix}-1`,
    booking_reference: `BK-${suffix}1`,
    customer_id: profile.id,
    vehicle_id: v1.id,
    garage_id: primaryGarageId,
    technician_id: primaryTechId,
    bay_number: 'Bay 3 (Hydraulic Lift)',
    status: 'awaiting_approval',
    service_type: 'Brake Service',
    current_stage_notes:
      'Multi-point inspection complete. Front brake pads measured at 2.2mm; brake fluid moisture at 3.8%.',
    intake_mileage: 34250,
    customer_concern: 'Slight metallic vibration under moderate deceleration.',
    total_estimate: 485.0,
    total_actual: 0,
    preferred_time: '10:00 AM',
    payment_status: 'unpaid',
    paid_amount: 0,
    created_at: new Date(now - 1000 * 60 * 90).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 15).toISOString(),
  };

  const jobCompleted: Job = {
    id: crypto.randomUUID(),
    job_number: `SS-2026-${suffix}-2`,
    booking_reference: `BK-${suffix}2`,
    customer_id: profile.id,
    vehicle_id: v2.id,
    garage_id: secondaryGarageId,
    technician_id: technicians[1]?.id || primaryTechId,
    bay_number: 'Bay 4 (EV & Hybrid Specialist)',
    status: 'completed',
    service_type: 'General Service',
    current_stage_notes: '4-wheel laser alignment and EV coolant loop inspection completed.',
    intake_mileage: 18900,
    customer_concern: 'Annual EV thermal & suspension inspection.',
    total_estimate: 265.0,
    total_actual: 265.0,
    payment_status: 'paid',
    paid_amount: 265.0,
    paid_at: new Date(now - 86400000 * 12).toISOString(),
    created_at: new Date(now - 86400000 * 14).toISOString(),
    updated_at: new Date(now - 86400000 * 12).toISOString(),
  };

  const insertJob = db.prepare('INSERT OR REPLACE INTO jobs (id, data, created_at) VALUES (?, ?, ?)');
  insertJob.run(jobActive.id, JSON.stringify(jobActive), jobActive.created_at);
  insertJob.run(jobCompleted.id, JSON.stringify(jobCompleted), jobCompleted.created_at);

  const items: EstimateItem[] = [
    {
      id: crypto.randomUUID(),
      job_id: jobActive.id,
      name: 'Front Ceramic Brake Pads & Slotted Rotors',
      reason: 'Pads measured at 2.2mm (safety threshold 3.0mm).',
      part_cost: 220,
      labor_cost: 95,
      total_cost: 315,
      status: 'pending',
      created_at: new Date(now - 1000 * 60 * 30).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      job_id: jobActive.id,
      name: 'Brake Fluid Flush & Bleed (DOT 4 LV)',
      reason: 'Moisture content at 3.8% (safety limit < 2.0%).',
      part_cost: 35,
      labor_cost: 45,
      total_cost: 80,
      status: 'pending',
      created_at: new Date(now - 1000 * 60 * 25).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      job_id: jobActive.id,
      name: 'Cabin Activated Carbon Filter',
      reason: 'Preventive airflow cleaning.',
      part_cost: 45,
      labor_cost: 45,
      total_cost: 90,
      status: 'approved',
      created_at: new Date(now - 1000 * 60 * 20).toISOString(),
    },
  ];
  const insertEst = db.prepare(
    'INSERT OR REPLACE INTO estimate_items (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  );
  for (const it of items) {
    insertEst.run(it.id, it.job_id, JSON.stringify(it), it.created_at);
  }

  const evt: JobEvent = {
    id: crypto.randomUUID(),
    job_id: jobActive.id,
    actor_id: profile.id,
    actor_name: profile.full_name,
    event_type: 'status_change',
    title: 'Vehicle Checked In & Assigned to Bay 3',
    description: 'Visual inspection proof and cost estimate ready for review.',
    created_at: new Date(now - 1000 * 60 * 40).toISOString(),
  };
  insertJobEvent(db, evt);
}

// ==============================================================================
// SQLite Authentication & Session Management
// ==============================================================================

export function registerUserInDb(params: {
  role: 'customer' | 'mechanic';
  fullName: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  city?: string;
  state?: string;
  postalCode?: string;
  experience?: string;
  specialization?: string;
  serviceCenterDetails?: string;
  garageId?: string;
}): {
  ok: boolean;
  error?: string;
  profile?: Profile;
  sessionId?: string;
  autoSignedIn?: boolean;
} {
  const db = getDb();
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!params.password || params.password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const existing = db
    .prepare('SELECT user_id FROM auth_accounts WHERE email = ?')
    .get(cleanEmail) as { user_id: string } | undefined;
  if (existing) {
    return { ok: false, error: 'An account with this email address already exists.' };
  }

  const userId = crypto.randomUUID();
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(params.password);
  const assignedRole: UserRole = params.role === 'mechanic' ? 'mechanic' : 'customer';
  const approvalStatus = 'approved';
  const garages = readAll<Garage>(db, 'garages');
  const resolvedGarageId =
    params.garageId || (assignedRole === 'mechanic' ? garages[0]?.id : undefined);

  const profile: Profile = {
    id: userId,
    role: assignedRole,
    full_name: params.fullName.trim(),
    phone: params.phone.trim(),
    email: cleanEmail,
    address: params.address.trim(),
    city: params.city?.trim() || undefined,
    state: params.state?.trim() || undefined,
    postal_code: params.postalCode?.trim() || undefined,
    experience: params.experience?.trim() || undefined,
    specialization: params.specialization?.trim() || undefined,
    service_center_details: params.serviceCenterDetails?.trim() || undefined,
    garage_id: resolvedGarageId,
    approval_status: approvalStatus,
    is_active: true,
    created_at: now,
    updated_at: now,
  };

  db.prepare(
    'INSERT INTO auth_accounts (user_id, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, cleanEmail, hash, salt, now);

  db.prepare('INSERT INTO profiles (id, data) VALUES (?, ?)').run(userId, JSON.stringify(profile));

  if (assignedRole === 'customer') {
    provisionStarterWorkspaceForCustomer(db, profile);
  } else if (assignedRole === 'mechanic' && resolvedGarageId) {
    const newTech: Technician = {
      id: crypto.randomUUID(),
      garage_id: resolvedGarageId,
      profile_id: userId,
      name: profile.full_name,
      specialization: profile.specialization || 'Certified Service Technician',
      phone: profile.phone,
      rating_avg: 5.0,
      rating_count: 0,
      is_active: true,
      created_at: now,
    };
    db.prepare('INSERT OR REPLACE INTO technicians (id, data) VALUES (?, ?)').run(
      newTech.id,
      JSON.stringify(newTech)
    );
  }

  const sessionId = createSessionInDb(userId);

  bumpVersion(db);
  return {
    ok: true,
    profile,
    sessionId,
    autoSignedIn: true,
  };
}

export function authenticateUserInDb(
  email: string,
  password: string,
  expectedRole?: UserRole
): {
  ok: boolean;
  error?: string;
  inactiveAccount?: boolean;
  pendingApproval?: boolean;
  profile?: Profile;
  sessionId?: string;
} {
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const account = db
    .prepare('SELECT user_id, password_hash, salt FROM auth_accounts WHERE email = ?')
    .get(cleanEmail) as { user_id: string; password_hash: string; salt: string } | undefined;

  if (!account) {
    return {
      ok: false,
      error: 'No account found for this email address. Please register a new account first.',
    };
  }

  if (!verifyPassword(password, account.salt, account.password_hash)) {
    return {
      ok: false,
      error: 'Incorrect password. Please check your password and try again.',
    };
  }

  const profileRow = db
    .prepare('SELECT data FROM profiles WHERE id = ?')
    .get(account.user_id) as { data: string } | undefined;

  if (!profileRow) {
    return { ok: false, error: 'User profile not found in SQLite database.' };
  }

  const profile = JSON.parse(profileRow.data) as Profile;

  if (profile.is_active === false) {
    return {
      ok: false,
      inactiveAccount: true,
      error: 'This account has been deactivated. Contact your service center administrator.',
    };
  }

  if (expectedRole && profile.role !== expectedRole) {
    return {
      ok: false,
      error: `Access denied: this login portal is restricted to ${expectedRole} accounts. Your account role is "${profile.role}".`,
    };
  }

  if (profile.role === 'mechanic' && profile.approval_status !== 'approved') {
    return {
      ok: false,
      pendingApproval: true,
      profile,
      error:
        profile.approval_status === 'rejected'
          ? 'Your mechanic application was declined by the service center administrator.'
          : 'Your mechanic account is waiting for admin approval.',
    };
  }

  const sessionId = createSessionInDb(profile.id);
  return { ok: true, profile, sessionId };
}

export function createSessionInDb(userId: string): string {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30).toISOString();
  db.prepare(
    'INSERT INTO auth_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(sessionId, userId, expiresAt, now.toISOString());
  return sessionId;
}

export function getProfileBySessionId(sessionId: string): Profile | null {
  const db = getDb();
  const row = db
    .prepare('SELECT user_id, expires_at FROM auth_sessions WHERE token = ?')
    .get(sessionId) as { user_id: string; expires_at: string } | undefined;
  if (!row) return null;
  if (Date.now() > new Date(row.expires_at).getTime()) {
    db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(sessionId);
    return null;
  }
  const profRow = db
    .prepare('SELECT data FROM profiles WHERE id = ?')
    .get(row.user_id) as { data: string } | undefined;
  return profRow ? (JSON.parse(profRow.data) as Profile) : null;
}

export function deleteSessionInDb(sessionId: string) {
  const db = getDb();
  db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(sessionId);
}

export function updatePasswordInDb(userId: string, newPassword: string): { ok: boolean; error?: string } {
  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const db = getDb();
  const { salt, hash } = hashPassword(newPassword);
  const res = db
    .prepare('UPDATE auth_accounts SET password_hash = ?, salt = ? WHERE user_id = ?')
    .run(hash, salt, userId);
  if (res.changes === 0) {
    return { ok: false, error: 'Account not found.' };
  }
  return { ok: true };
}

export function resetPasswordByEmailInDb(
  email: string,
  newPassword?: string
): { ok: boolean; error?: string; message?: string } {
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const acc = db
    .prepare('SELECT user_id FROM auth_accounts WHERE email = ?')
    .get(cleanEmail) as { user_id: string } | undefined;
  if (!acc) {
    return { ok: false, error: 'No account found for that email address.' };
  }
  if (newPassword) {
    return updatePasswordInDb(acc.user_id, newPassword);
  }
  return {
    ok: true,
    message: 'Account verified in local SQLite. Enter your new password on the reset screen.',
  };
}

export function getNearbyServiceCentersFromDb(params: {
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number;
  search?: string;
}): Garage[] {
  const db = getDb();
  const { lat = null, lng = null, radiusKm = 50, search = '' } = params;
  const q = search.trim().toLowerCase();

  return readAll<Garage>(db, 'garages')
    .filter((g) => g.is_active !== false)
    .map((g) => {
      const dist =
        lat != null && lng != null && g.latitude != null && g.longitude != null
          ? haversineDistanceKm(lat, lng, g.latitude, g.longitude)
          : null;
      return { ...g, distance_km: dist };
    })
    .filter((g) => {
      if (lat != null && lng != null && g.distance_km != null && g.distance_km > radiusKm) {
        return false;
      }
      if (!q) return true;
      const hay = [
        g.name,
        g.address,
        g.city,
        g.state,
        g.postal_code,
        ...(g.services_offered || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      if (a.distance_km != null && b.distance_km != null) return a.distance_km - b.distance_km;
      return b.rating_avg - a.rating_avg;
    });
}

const discoveredCells = new Map<string, number>();

function mapOsmServices(tags: Record<string, string>): string[] {
  const shop = (tags.shop || '').toLowerCase();
  const amenity = (tags.amenity || '').toLowerCase();
  if (shop === 'tyres') return ['Tyre Service', 'Wheel Alignment', 'General Service'];
  if (amenity === 'car_wash') return ['Car Wash', 'Detailing', 'General Service'];
  if (shop === 'motorcycle_repair') return ['General Service', 'Engine Repair', 'Oil Change'];
  if (shop === 'car') return ['General Service', 'Authorized Inspection', 'Brake Service'];
  return ['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'];
}

export async function findAndSyncNearbyServiceCenters(params: {
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number;
  search?: string;
}): Promise<Garage[]> {
  const existing = getNearbyServiceCentersFromDb(params);
  const { lat = null, lng = null, radiusKm = 50 } = params;

  if (
    lat === null ||
    lng === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    existing.length >= 2
  ) {
    return existing;
  }

  const cellKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const lastQueried = discoveredCells.get(cellKey);
  if (lastQueried && Date.now() - lastQueried < 10 * 60 * 1000) {
    return existing;
  }
  discoveredCells.set(cellKey, Date.now());

  const discovered: Garage[] = [];
  const searchMeters = Math.min(Math.max(Math.round(radiusKm), 25), 50) * 1000;

  // 1. Query OpenStreetMap Overpass API for real mapped vehicle repair centers around (lat, lng)
  try {
    const query = `[out:json][timeout:5];(node["shop"~"car_repair|tyres|car|motorcycle_repair"](around:${searchMeters},${lat},${lng});way["shop"~"car_repair|tyres|car|motorcycle_repair"](around:${searchMeters},${lat},${lng});node["amenity"="car_wash"](around:${searchMeters},${lat},${lng}););out center 18;`;
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };
      for (const el of json.elements || []) {
        const tags = el.tags || {};
        const name = (tags.name || tags['name:en'] || tags.brand || '').trim();
        const gLat = el.lat ?? el.center?.lat;
        const gLng = el.lon ?? el.center?.lon;
        if (!name || typeof gLat !== 'number' || typeof gLng !== 'number') continue;
        const city = tags['addr:city'] || tags['addr:town'] || tags['addr:district'] || '';
        const street = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:neighbourhood'],
          city,
          tags['addr:state'],
          tags['addr:postcode'],
        ]
          .filter(Boolean)
          .join(', ');
        discovered.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          address: street || tags['addr:full'] || `${city || 'Nearby Area'} (Verified OSM Location)`,
          city: city || undefined,
          state: tags['addr:state'] || undefined,
          postal_code: tags['addr:postcode'] || undefined,
          latitude: gLat,
          longitude: gLng,
          phone: tags.phone || tags['contact:phone'] || '',
          email: tags.email || tags['contact:email'] || undefined,
          operating_hours: tags.opening_hours || 'Mon-Sat: 9:00 AM - 7:30 PM',
          services_offered: mapOsmServices(tags),
          rating_avg: 4.6,
          rating_count: 12,
          total_bays: 4,
          is_active: true,
          created_at: new Date().toISOString(),
        });
      }
    }
  } catch {
    // Overpass unavailable or timed out
  }

  // 2. Fallback to bounded Nominatim search around customer coordinates if Overpass returned < 2 shops
  if (discovered.length < 2) {
    const delta = 0.25; // ~27km bounding box around customer
    const viewbox = `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(
      lng + delta
    ).toFixed(4)},${(lat - delta).toFixed(4)}`;
    for (const term of ['car repair', 'motors', 'service centre']) {
      if (discovered.length >= 6) break;
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&bounded=1&limit=6&viewbox=${viewbox}&q=${encodeURIComponent(
          term
        )}`;
        const nomRes = await fetch(nomUrl, {
          headers: {
            'User-Agent': 'ServiceSync/1.0 (Vehicle Service Transparency Platform)',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(5000),
          cache: 'no-store',
        });
        if (!nomRes.ok) continue;
        const rows = (await nomRes.json()) as Array<{
          osm_type?: string;
          osm_id?: number;
          lat: string;
          lon: string;
          name?: string;
          display_name?: string;
          address?: Record<string, string>;
        }>;
        for (const r of rows) {
          const gLat = Number(r.lat);
          const gLng = Number(r.lon);
          const title = (r.name || r.display_name?.split(',')[0] || '').trim();
          const gid = `osm-${r.osm_type || 'n'}-${r.osm_id || Math.round(gLat * 1e5)}`;
          if (!title || !Number.isFinite(gLat) || !Number.isFinite(gLng)) continue;
          if (discovered.some((d) => d.id === gid)) continue;
          const addr = r.address || {};
          discovered.push({
            id: gid,
            name: title,
            address: r.display_name || title,
            city: addr.city || addr.town || addr.county || undefined,
            state: addr.state || undefined,
            postal_code: addr.postcode || undefined,
            latitude: gLat,
            longitude: gLng,
            phone: '',
            operating_hours: 'Mon-Sat: 9:00 AM - 7:30 PM',
            services_offered: ['General Service', 'Engine Repair', 'Brake Service', 'Oil Change'],
            rating_avg: 4.5,
            rating_count: 8,
            total_bays: 4,
            is_active: true,
            created_at: new Date().toISOString(),
          });
        }
      } catch {
        // Ignore transient Nominatim errors
      }
    }
  }

  if (discovered.length > 0) {
    const db = getDb();
    const stmt = db.prepare('INSERT OR IGNORE INTO garages (id, data) VALUES (?, ?)');
    for (const g of discovered) {
      stmt.run(g.id, JSON.stringify(g));
    }
  }

  return getNearbyServiceCentersFromDb(params);
}

export function recordVerifiedPaymentInDb(params: {
  jobId: string;
  customerId: string;
  method: string;
  isAdminOverride?: boolean;
}): {
  ok: boolean;
  status?: number;
  error?: string;
  transactionRef?: string;
  amount?: number;
  payment?: PaymentRecord;
  snapshot?: SyncSnapshot;
} {
  const db = getDb();
  const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(params.jobId) as
    | { data: string }
    | undefined;
  if (!jobRow) {
    return { ok: false, status: 404, error: 'Service job not found.' };
  }
  const job = JSON.parse(jobRow.data) as Job;

  if (!params.isAdminOverride && job.customer_id !== params.customerId) {
    return { ok: false, status: 403, error: 'Forbidden: job does not belong to authenticated owner.' };
  }

  if (job.payment_status === 'paid') {
    return { ok: false, status: 400, error: 'This invoice has already been paid and verified.' };
  }

  const items = (
    db.prepare('SELECT data FROM estimate_items WHERE job_id = ?').all(job.id) as Array<{
      data: string;
    }>
  ).map((r) => JSON.parse(r.data) as EstimateItem);

  const approvedSubtotal = items
    .filter((i) => i.status === 'approved')
    .reduce((sum, i) => sum + Number(i.total_cost || 0) + Number(i.tax_amount || 0), 0);

  const serverComputedAmount = Number(
    (approvedSubtotal > 0 ? approvedSubtotal : Number(job.total_actual || job.total_estimate || 0)).toFixed(
      2
    )
  );

  if (serverComputedAmount <= 0) {
    return { ok: false, status: 400, error: 'No approved payable balance exists on this job.' };
  }

  const gatewaySig = crypto
    .createHmac('sha256', process.env.SERVICESYNC_AUTH_SECRET || 'servicesync-sqlite-payment-key')
    .update(`${job.id}:${job.customer_id}:${serverComputedAmount}:${Date.now()}`)
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();
  const transactionRef = `SS-${params.method.replace(/\s+/g, '').toUpperCase().slice(0, 4)}-${gatewaySig}`;
  const now = new Date().toISOString();

  const payment: PaymentRecord = {
    id: crypto.randomUUID(),
    job_id: job.id,
    customer_id: job.customer_id,
    garage_id: job.garage_id,
    amount: serverComputedAmount,
    method: params.method,
    transaction_ref: transactionRef,
    status: 'paid',
    created_at: now,
  };

  db.prepare(
    'INSERT OR REPLACE INTO payments (id, job_id, customer_id, data, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(payment.id, payment.job_id, payment.customer_id, JSON.stringify(payment), payment.created_at);

  job.payment_status = 'paid';
  job.paid_amount = serverComputedAmount;
  job.paid_at = now;
  job.updated_at = now;
  db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(job), job.id);

  insertJobEvent(db, {
    id: crypto.randomUUID(),
    job_id: job.id,
    actor_id: params.customerId,
    actor_name: 'Vehicle Owner',
    event_type: 'note_added',
    title: `Payment Verified ($${serverComputedAmount.toFixed(2)})`,
    description: `Settled via ${params.method}. Gateway Ref: ${transactionRef}`,
    metadata: { transaction_ref: transactionRef, method: params.method, amount: serverComputedAmount },
    created_at: now,
  });

  insertNotification(
    db,
    job,
    'Payment Confirmation',
    `Payment of $${serverComputedAmount.toFixed(2)} confirmed for ${job.job_number} (${transactionRef}).`
  );

  bumpVersion(db);
  return {
    ok: true,
    status: 200,
    transactionRef,
    amount: serverComputedAmount,
    payment,
    snapshot: getFullSnapshot(),
  };
}

// ==============================================================================
// Disk File Uploads & Sync Helpers
// ==============================================================================

export function saveBase64Upload(mediaId: string, dataUrl: string, folder = ''): string | null {
  try {
    const match = /^data:([a-zA-Z0-9+.-]+\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl);
    if (!match) return null;
    const mime = match[1].toLowerCase();
    const ext = mime.includes('png')
      ? 'png'
      : mime.includes('webp')
      ? 'webp'
      : mime.includes('mp4')
      ? 'mp4'
      : mime.includes('webm')
      ? 'webm'
      : 'jpg';
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = safeFolder ? path.join(UPLOADS_DIR, safeFolder) : UPLOADS_DIR;
    fs.mkdirSync(targetDir, { recursive: true });
    const fileName = `${mediaId}.${ext}`;
    fs.writeFileSync(path.join(targetDir, fileName), Buffer.from(match[2], 'base64'));
    return safeFolder ? `/api/uploads/${safeFolder}/${fileName}` : `/api/uploads/${fileName}`;
  } catch {
    return null;
  }
}

export function saveBinaryUpload(folder: string, fileName: string, data: Uint8Array): string {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
  const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, safeName), data);
  return `/api/uploads/${safeFolder}/${safeName}`;
}

function insertJobEvent(db: DatabaseSync, event: JobEvent) {
  db.prepare(
    'INSERT OR REPLACE INTO job_events (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
  ).run(event.id, event.job_id, JSON.stringify(event), event.created_at);
}

function insertNotification(
  db: DatabaseSync,
  job: Job | undefined,
  title: string,
  message: string,
  userId?: string
) {
  const notif: NotificationLog & { user_id?: string } = {
    id: crypto.randomUUID(),
    user_id: userId || job?.customer_id,
    job_id: job?.id || '',
    channel: 'in_app',
    recipient_name: job ? 'Vehicle Owner' : 'Customer',
    title,
    message,
    status: 'sent',
    provider: 'demo_hub',
    read: false,
    created_at: new Date().toISOString(),
  };
  db.prepare(
    'INSERT OR REPLACE INTO notifications (id, data, created_at) VALUES (?, ?, ?)'
  ).run(notif.id, JSON.stringify(notif), notif.created_at);
}

function recalculateJobEstimate(db: DatabaseSync, jobId: string) {
  const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(jobId) as
    | { data: string }
    | undefined;
  if (!jobRow) return;
  const job = JSON.parse(jobRow.data) as Job;
  const items = db
    .prepare('SELECT data FROM estimate_items WHERE job_id = ?')
    .all(jobId) as Array<{ data: string }>;
  const total = items
    .map((r) => JSON.parse(r.data) as EstimateItem)
    .reduce((sum, item) => sum + (item.status !== 'declined' ? item.total_cost : 0), 0);
  job.total_estimate = total;
  job.updated_at = new Date().toISOString();
  db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(job), jobId);
}

export function applySyncAction(
  action: string,
  payload: Record<string, unknown>
): { ok: boolean; error?: string; result?: unknown; snapshot: SyncSnapshot } {
  const db = getDb();

  if (action === 'add_vehicle') {
    const vehicle = payload.vehicle as Vehicle;
    if (vehicle.image_url?.startsWith('data:image/')) {
      const saved = saveBase64Upload(vehicle.id, vehicle.image_url, 'vehicles');
      if (saved) vehicle.image_url = saved;
    }
    db.prepare('INSERT OR REPLACE INTO vehicles (id, data, created_at) VALUES (?, ?, ?)').run(
      vehicle.id,
      JSON.stringify(vehicle),
      vehicle.created_at || new Date().toISOString()
    );
    bumpVersion(db);
    return { ok: true, result: vehicle, snapshot: getFullSnapshot() };
  }

  if (action === 'update_vehicle') {
    const vehicleId = String(payload.vehicleId || '');
    const updates = (payload.updates || {}) as Partial<Vehicle>;
    const row = db.prepare('SELECT data FROM vehicles WHERE id = ?').get(vehicleId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Vehicle not found', snapshot: getFullSnapshot() };
    }
    const existing = JSON.parse(row.data) as Vehicle;
    const next: Vehicle = { ...existing, ...updates };
    if (next.image_url?.startsWith('data:image/')) {
      const saved = saveBase64Upload(vehicleId, next.image_url, 'vehicles');
      if (saved) next.image_url = saved;
    }
    db.prepare('UPDATE vehicles SET data = ? WHERE id = ?').run(JSON.stringify(next), vehicleId);
    bumpVersion(db);
    return { ok: true, result: next, snapshot: getFullSnapshot() };
  }

  if (action === 'delete_vehicle') {
    const vehicleId = String(payload.vehicleId || '');
    db.prepare('DELETE FROM vehicles WHERE id = ?').run(vehicleId);
    bumpVersion(db);
    return { ok: true, snapshot: getFullSnapshot() };
  }

  if (action === 'create_job' || action === 'book_service') {
    const job = payload.job as Job;
    const event = payload.event as JobEvent | undefined;
    db.prepare('INSERT OR REPLACE INTO jobs (id, data, created_at) VALUES (?, ?, ?)').run(
      job.id,
      JSON.stringify(job),
      job.created_at || new Date().toISOString()
    );
    if (event) insertJobEvent(db, event);
    insertNotification(
      db,
      job,
      action === 'book_service' ? 'Booking Confirmed' : 'Vehicle Checked In',
      action === 'book_service'
        ? `Service booking ${job.booking_reference || job.job_number} received for ${job.service_type || 'General Service'}.`
        : `Job ${job.job_number} is checked in at ${job.bay_number}.`
    );
    bumpVersion(db);
    return { ok: true, result: job, snapshot: getFullSnapshot() };
  }

  if (action === 'update_job_status') {
    const jobId = String(payload.jobId || '');
    const newStatus = String(payload.newStatus || '') as JobStatus;
    const notes = payload.notes as string | undefined;
    const actorName = (payload.actorName as string | undefined) || 'Shop Floor';

    const row = db.prepare('SELECT data FROM jobs WHERE id = ?').get(jobId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Job not found', snapshot: getFullSnapshot() };
    }
    const currentJob = JSON.parse(row.data) as Job;

    const items = (
      db.prepare('SELECT data FROM estimate_items WHERE job_id = ?').all(jobId) as Array<{
        data: string;
      }>
    ).map((r) => JSON.parse(r.data) as EstimateItem);

    if (newStatus === 'in_progress' && currentJob.status !== 'in_progress') {
      const pendingCount = items.filter((i) => i.status === 'pending').length;
      if (pendingCount > 0) {
        return {
          ok: false,
          error: `Cannot start repair. There are ${pendingCount} estimate item(s) pending customer authorization!`,
          snapshot: getFullSnapshot(),
        };
      }
    }

    let computedActual = currentJob.total_actual;
    if (newStatus === 'ready' || newStatus === 'completed') {
      computedActual = items
        .filter((i) => i.status === 'approved')
        .reduce((sum, i) => sum + i.total_cost, 0);
    }

    const updatedJob: Job = {
      ...currentJob,
      status: newStatus,
      total_actual: computedActual,
      current_stage_notes: notes !== undefined ? notes : currentJob.current_stage_notes,
      updated_at: new Date().toISOString(),
    };
    db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(updatedJob), jobId);

    const evt = (payload.event as JobEvent | undefined) || {
      id: crypto.randomUUID(),
      job_id: jobId,
      actor_name: actorName,
      event_type: 'status_change' as const,
      title: `Stage updated to ${newStatus}`,
      description: notes || `Job status advanced to ${newStatus}.`,
      metadata: { old_status: currentJob.status, new_status: newStatus },
      created_at: new Date().toISOString(),
    };
    insertJobEvent(db, evt);

    if (newStatus === 'awaiting_approval' || newStatus === 'ready' || newStatus === 'completed') {
      insertNotification(
        db,
        updatedJob,
        `Status: ${newStatus.replace('_', ' ')}`,
        `Job ${updatedJob.job_number} moved to ${newStatus.replace('_', ' ')}.`
      );
    }

    bumpVersion(db);
    return { ok: true, result: updatedJob, snapshot: getFullSnapshot() };
  }

  if (action === 'update_job_bay') {
    const jobId = String(payload.jobId || '');
    const bayNumber = String(payload.bayNumber || '');
    const row = db.prepare('SELECT data FROM jobs WHERE id = ?').get(jobId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Job not found', snapshot: getFullSnapshot() };
    }
    const job = JSON.parse(row.data) as Job;
    job.bay_number = bayNumber;
    job.updated_at = new Date().toISOString();
    db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(job), jobId);
    if (payload.event) insertJobEvent(db, payload.event as JobEvent);
    bumpVersion(db);
    return { ok: true, result: job, snapshot: getFullSnapshot() };
  }

  if (action === 'assign_job_mechanic_bay') {
    const jobId = String(payload.jobId || '');
    const technicianId = String(payload.technicianId || '');
    const bayNumber = String(payload.bayNumber || '');
    const actorName = String(payload.actorName || 'Service Center Admin');

    const row = db.prepare('SELECT data FROM jobs WHERE id = ?').get(jobId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Job not found', snapshot: getFullSnapshot() };
    }
    const job = JSON.parse(row.data) as Job;
    job.technician_id = technicianId || undefined;
    job.bay_number = bayNumber;
    job.updated_at = new Date().toISOString();
    db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(job), jobId);

    const techRow = technicianId
      ? (db.prepare('SELECT data FROM technicians WHERE id = ?').get(technicianId) as
          | { data: string }
          | undefined)
      : undefined;
    const tech = techRow ? (JSON.parse(techRow.data) as Technician) : undefined;
    insertJobEvent(db, {
      id: crypto.randomUUID(),
      job_id: jobId,
      actor_name: actorName,
      event_type: 'note_added',
      title: 'Technician & Bay Assigned',
      description: `Assigned ${tech ? tech.name : 'technician'} to ${bayNumber}.`,
      created_at: new Date().toISOString(),
    });
    bumpVersion(db);
    return { ok: true, result: job, snapshot: getFullSnapshot() };
  }

  if (action === 'add_estimate_item') {
    const item = payload.item as EstimateItem;
    db.prepare(
      'INSERT OR REPLACE INTO estimate_items (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
    ).run(item.id, item.job_id, JSON.stringify(item), item.created_at || new Date().toISOString());
    recalculateJobEstimate(db, item.job_id);
    if (payload.moveJobToAwaiting) {
      const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(item.job_id) as
        | { data: string }
        | undefined;
      if (jobRow) {
        const j = JSON.parse(jobRow.data) as Job;
        j.status = 'awaiting_approval';
        j.updated_at = new Date().toISOString();
        db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(j), j.id);
      }
    }
    if (payload.event) insertJobEvent(db, payload.event as JobEvent);
    bumpVersion(db);
    return { ok: true, result: item, snapshot: getFullSnapshot() };
  }

  if (action === 'update_estimate_item_status') {
    const itemId = String(payload.itemId || '');
    const status = payload.status as 'approved' | 'declined';
    const comment = payload.comment as string | undefined;
    const row = db.prepare('SELECT data FROM estimate_items WHERE id = ?').get(itemId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Estimate item not found', snapshot: getFullSnapshot() };
    }
    const item = JSON.parse(row.data) as EstimateItem;
    item.status = status;
    if (comment !== undefined) item.customer_comment = comment;
    if (status === 'approved') item.approved_at = new Date().toISOString();
    item.updated_at = new Date().toISOString();
    db.prepare('UPDATE estimate_items SET data = ? WHERE id = ?').run(
      JSON.stringify(item),
      itemId
    );
    recalculateJobEstimate(db, item.job_id);
    const evt = (payload.event as JobEvent | undefined) || {
      id: crypto.randomUUID(),
      job_id: item.job_id,
      actor_name: (payload.customerName as string | undefined) || 'Vehicle Owner',
      event_type: 'estimate_decision' as const,
      title: `Estimate ${status.toUpperCase()}: ${item.name}`,
      description: comment ? `Owner Note: "${comment}"` : `Item ${status} by owner.`,
      metadata: { item_id: itemId, status },
      created_at: new Date().toISOString(),
    };
    insertJobEvent(db, evt);
    bumpVersion(db);
    return { ok: true, result: item, snapshot: getFullSnapshot() };
  }

  if (action === 'add_media') {
    const media = { ...(payload.media as MediaItem) };
    if (media.url.startsWith('data:image/')) {
      const savedPath = saveBase64Upload(media.id, media.url);
      if (savedPath) {
        media.url = savedPath;
        media.annotated_url = savedPath;
      }
    }
    if (media.original_url?.startsWith('data:image/')) {
      const origPath = saveBase64Upload(`${media.id}_orig`, media.original_url);
      if (origPath) media.original_url = origPath;
    }
    db.prepare(
      'INSERT OR REPLACE INTO media (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
    ).run(media.id, media.job_id, JSON.stringify(media), media.created_at || new Date().toISOString());
    if (payload.event) insertJobEvent(db, payload.event as JobEvent);
    bumpVersion(db);
    return { ok: true, result: media, snapshot: getFullSnapshot() };
  }

  if (action === 'delete_media') {
    const mediaId = String(payload.mediaId || '');
    db.prepare('DELETE FROM media WHERE id = ?').run(mediaId);
    bumpVersion(db);
    return { ok: true, snapshot: getFullSnapshot() };
  }

  if (action === 'submit_rating') {
    const rating = payload.rating as Rating;
    const allowAnyStage = Boolean(payload.allowDirect);
    if (rating.job_id && !allowAnyStage) {
      const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(rating.job_id) as
        | { data: string }
        | undefined;
      if (!jobRow) {
        return { ok: false, error: 'Job not found', snapshot: getFullSnapshot() };
      }
      const job = JSON.parse(jobRow.data) as Job;
      if (job.status !== 'ready' && job.status !== 'completed') {
        return {
          ok: false,
          error: 'Ratings can only be submitted once service is ready or completed.',
          snapshot: getFullSnapshot(),
        };
      }
    }

    const existing = db
      .prepare('SELECT id FROM ratings WHERE job_id = ?')
      .get(rating.job_id) as { id: string } | undefined;

    db.prepare(
      'INSERT OR REPLACE INTO ratings (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
    ).run(rating.id, rating.job_id, JSON.stringify(rating), rating.created_at || new Date().toISOString());

    if (!existing) {
      const tRow = db
        .prepare('SELECT data FROM technicians WHERE id = ?')
        .get(rating.technician_id) as { data: string } | undefined;
      if (tRow) {
        const tech = JSON.parse(tRow.data) as Technician;
        const nextCount = tech.rating_count + 1;
        tech.rating_avg = Number(
          ((tech.rating_avg * tech.rating_count + rating.score) / nextCount).toFixed(2)
        );
        tech.rating_count = nextCount;
        db.prepare('UPDATE technicians SET data = ? WHERE id = ?').run(
          JSON.stringify(tech),
          tech.id
        );
      }

      if (rating.garage_id) {
        const gRow = db
          .prepare('SELECT data FROM garages WHERE id = ?')
          .get(rating.garage_id) as { data: string } | undefined;
        if (gRow) {
          const garage = JSON.parse(gRow.data) as Garage;
          const nextCount = garage.rating_count + 1;
          garage.rating_avg = Number(
            ((garage.rating_avg * garage.rating_count + rating.score) / nextCount).toFixed(2)
          );
          garage.rating_count = nextCount;
          db.prepare('UPDATE garages SET data = ? WHERE id = ?').run(
            JSON.stringify(garage),
            garage.id
          );
        }
      }
    }

    if (payload.event) insertJobEvent(db, payload.event as JobEvent);
    bumpVersion(db);
    return { ok: true, result: rating, snapshot: getFullSnapshot() };
  }

  if (action === 'add_notification') {
    const notif = payload.notification as NotificationLog & { user_id?: string };
    db.prepare(
      'INSERT OR REPLACE INTO notifications (id, data, created_at) VALUES (?, ?, ?)'
    ).run(notif.id, JSON.stringify(notif), notif.created_at || new Date().toISOString());
    bumpVersion(db);
    return { ok: true, result: notif, snapshot: getFullSnapshot() };
  }

  if (action === 'mark_notification_read') {
    const notificationId = String(payload.notificationId || '');
    const row = db
      .prepare('SELECT data FROM notifications WHERE id = ?')
      .get(notificationId) as { data: string } | undefined;
    if (row) {
      const n = JSON.parse(row.data) as NotificationLog & { is_read?: boolean };
      n.read = true;
      n.is_read = true;
      db.prepare('UPDATE notifications SET data = ? WHERE id = ?').run(
        JSON.stringify(n),
        notificationId
      );
      bumpVersion(db);
    }
    return { ok: true, snapshot: getFullSnapshot() };
  }

  if (action === 'mark_notifications_read') {
    const userId = payload.userId ? String(payload.userId) : null;
    const rows = db.prepare('SELECT id, data FROM notifications').all() as Array<{
      id: string;
      data: string;
    }>;
    const stmt = db.prepare('UPDATE notifications SET data = ? WHERE id = ?');
    for (const r of rows) {
      const n = JSON.parse(r.data) as NotificationLog & { user_id?: string; is_read?: boolean };
      if (!userId || n.user_id === userId) {
        n.read = true;
        n.is_read = true;
        stmt.run(JSON.stringify(n), r.id);
      }
    }
    bumpVersion(db);
    return { ok: true, snapshot: getFullSnapshot() };
  }

  if (action === 'add_service_bay') {
    const bay = payload.bay as ServiceBay;
    db.prepare(
      'INSERT OR REPLACE INTO service_bays (id, garage_id, data, created_at) VALUES (?, ?, ?, ?)'
    ).run(bay.id, bay.garage_id, JSON.stringify(bay), bay.created_at || new Date().toISOString());
    bumpVersion(db);
    return { ok: true, result: bay, snapshot: getFullSnapshot() };
  }

  if (action === 'update_service_bay_status') {
    const bayId = String(payload.bayId || '');
    const status = String(payload.status || 'available') as ServiceBay['status'];
    const assignedJobId =
      payload.assignedJobId !== undefined ? (payload.assignedJobId as string | null) : undefined;
    const row = db.prepare('SELECT data FROM service_bays WHERE id = ?').get(bayId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Service bay not found', snapshot: getFullSnapshot() };
    }
    const bay = JSON.parse(row.data) as ServiceBay;
    bay.status = status;
    if (assignedJobId !== undefined) bay.assigned_job_id = assignedJobId;
    db.prepare('UPDATE service_bays SET data = ? WHERE id = ?').run(JSON.stringify(bay), bayId);
    bumpVersion(db);
    return { ok: true, result: bay, snapshot: getFullSnapshot() };
  }

  if (action === 'update_profile') {
    const profileId = String(payload.profileId || '');
    const updates = (payload.updates || {}) as Partial<Profile>;
    const row = db.prepare('SELECT data FROM profiles WHERE id = ?').get(profileId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Profile not found', snapshot: getFullSnapshot() };
    }
    const existing = JSON.parse(row.data) as Profile;
    const next: Profile = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    if (next.avatar_url?.startsWith('data:image/')) {
      const saved = saveBase64Upload(profileId, next.avatar_url, 'avatars');
      if (saved) next.avatar_url = saved;
    }
    db.prepare('UPDATE profiles SET data = ? WHERE id = ?').run(JSON.stringify(next), profileId);
    bumpVersion(db);
    return { ok: true, result: next, snapshot: getFullSnapshot() };
  }

  if (action === 'approve_or_reject_mechanic') {
    const profileId = String(payload.profileId || '');
    const approvalStatus = String(payload.approvalStatus || 'approved') as 'approved' | 'rejected';
    const garageId = payload.garageId ? String(payload.garageId) : undefined;
    const row = db.prepare('SELECT data FROM profiles WHERE id = ?').get(profileId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Mechanic profile not found', snapshot: getFullSnapshot() };
    }
    const target = JSON.parse(row.data) as Profile;
    const garages = readAll<Garage>(db, 'garages');
    const resolvedGarageId = garageId || target.garage_id || garages[0]?.id;

    const updated: Profile = {
      ...target,
      approval_status: approvalStatus,
      garage_id: resolvedGarageId,
      updated_at: new Date().toISOString(),
    };
    db.prepare('UPDATE profiles SET data = ? WHERE id = ?').run(JSON.stringify(updated), profileId);

    if (approvalStatus === 'approved' && resolvedGarageId) {
      const techs = readAll<Technician>(db, 'technicians');
      const existingTech = techs.find((t) => t.profile_id === profileId);
      if (!existingTech) {
        const newTech: Technician = {
          id: crypto.randomUUID(),
          garage_id: resolvedGarageId,
          profile_id: profileId,
          name: target.full_name,
          specialization: target.specialization || 'Certified Service Technician',
          phone: target.phone,
          rating_avg: 5.0,
          rating_count: 0,
          is_active: true,
          created_at: new Date().toISOString(),
        };
        db.prepare('INSERT OR REPLACE INTO technicians (id, data) VALUES (?, ?)').run(
          newTech.id,
          JSON.stringify(newTech)
        );
      } else {
        existingTech.is_active = true;
        db.prepare('UPDATE technicians SET data = ? WHERE id = ?').run(
          JSON.stringify(existingTech),
          existingTech.id
        );
      }
    }

    bumpVersion(db);
    return { ok: true, result: updated, snapshot: getFullSnapshot() };
  }

  if (action === 'create_garage') {
    const garage = payload.garage as Garage;
    const lat = Number(garage.latitude);
    const lng = Number(garage.longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return {
        ok: false,
        error: 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.',
        snapshot: getFullSnapshot(),
      };
    }
    db.prepare('INSERT OR REPLACE INTO garages (id, data) VALUES (?, ?)').run(
      garage.id,
      JSON.stringify(garage)
    );
    bumpVersion(db);
    return { ok: true, result: garage, snapshot: getFullSnapshot() };
  }

  if (action === 'toggle_garage_active') {
    const garageId = String(payload.garageId || '');
    const isActive = Boolean(payload.isActive);
    const row = db.prepare('SELECT data FROM garages WHERE id = ?').get(garageId) as
      | { data: string }
      | undefined;
    if (!row) {
      return { ok: false, error: 'Garage not found', snapshot: getFullSnapshot() };
    }
    const garage = JSON.parse(row.data) as Garage;
    garage.is_active = isActive;
    db.prepare('UPDATE garages SET data = ? WHERE id = ?').run(JSON.stringify(garage), garageId);
    bumpVersion(db);
    return { ok: true, result: garage, snapshot: getFullSnapshot() };
  }

  if (action === 'create_payment') {
    const payment = payload.payment as PaymentRecord;
    db.prepare(
      'INSERT OR REPLACE INTO payments (id, job_id, customer_id, data, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(
      payment.id,
      payment.job_id,
      payment.customer_id,
      JSON.stringify(payment),
      payment.created_at || new Date().toISOString()
    );
    const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(payment.job_id) as
      | { data: string }
      | undefined;
    if (jobRow) {
      const job = JSON.parse(jobRow.data) as Job;
      job.payment_status = 'paid';
      job.paid_amount = payment.amount;
      job.paid_at = payment.created_at;
      job.updated_at = new Date().toISOString();
      db.prepare('UPDATE jobs SET data = ? WHERE id = ?').run(JSON.stringify(job), job.id);
    }
    if (payload.event) insertJobEvent(db, payload.event as JobEvent);
    bumpVersion(db);
    return { ok: true, result: payment, snapshot: getFullSnapshot() };
  }

  if (action === 'add_message') {
    const msg = payload.message as ChatMessage;
    db.prepare(
      'INSERT OR REPLACE INTO messages (id, job_id, data, created_at) VALUES (?, ?, ?, ?)'
    ).run(msg.id, msg.job_id, JSON.stringify(msg), msg.created_at || new Date().toISOString());
    if (payload.recipientId) {
      const jobRow = db.prepare('SELECT data FROM jobs WHERE id = ?').get(msg.job_id) as
        | { data: string }
        | undefined;
      const job = jobRow ? (JSON.parse(jobRow.data) as Job) : undefined;
      insertNotification(
        db,
        job,
        `New Message on ${job?.job_number || 'Job Card'}`,
        `${msg.sender_name}: ${msg.body}`,
        String(payload.recipientId)
      );
    }
    bumpVersion(db);
    return { ok: true, result: msg, snapshot: getFullSnapshot() };
  }

  if (action === 'mark_messages_read') {
    const jobId = String(payload.jobId || '');
    const readerId = String(payload.readerId || '');
    const rows = db
      .prepare('SELECT id, data FROM messages WHERE job_id = ?')
      .all(jobId) as Array<{ id: string; data: string }>;
    const stmt = db.prepare('UPDATE messages SET data = ? WHERE id = ?');
    let changed = false;
    for (const r of rows) {
      const m = JSON.parse(r.data) as ChatMessage;
      if (!m.is_read && m.sender_id !== readerId) {
        m.is_read = true;
        stmt.run(JSON.stringify(m), r.id);
        changed = true;
      }
    }
    if (changed) bumpVersion(db);
    return { ok: true, snapshot: getFullSnapshot() };
  }

  if (action === 'add_audit_log') {
    const log = payload.log as AdminAuditLog;
    db.prepare(
      'INSERT OR REPLACE INTO admin_audit_logs (id, data, created_at) VALUES (?, ?, ?)'
    ).run(log.id, JSON.stringify(log), log.created_at || new Date().toISOString());
    bumpVersion(db);
    return { ok: true, result: log, snapshot: getFullSnapshot() };
  }

  if (action === 'reset_demo') {
    if (!process.env.SERVICESYNC_DB_PATH && !payload.forceReset) {
      return {
        ok: false,
        error: 'reset_demo is disabled on the live database to preserve registered accounts.',
        snapshot: getFullSnapshot(),
      };
    }
    seedDatabase(db);
    return { ok: true, snapshot: getFullSnapshot() };
  }

  return { ok: false, error: `Unknown action: ${action}`, snapshot: getFullSnapshot() };
}
